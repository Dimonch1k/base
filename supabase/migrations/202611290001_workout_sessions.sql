-- A completed day is a separate, immutable event. It prevents two devices from
-- advancing the same cycle twice and provides the source for the calendar.
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_date date not null,
  cycle_day smallint not null check (cycle_day between 1 and 4),
  status text not null check (status in ('completed', 'partial', 'recovery', 'skipped')),
  total_reps integer not null default 0 check (total_reps >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, session_date)
);

create index if not exists workout_sessions_user_date_idx
  on public.workout_sessions (user_id, session_date desc);

alter table public.workout_sessions enable row level security;

drop policy if exists "Users read their workout sessions" on public.workout_sessions;
create policy "Users read their workout sessions" on public.workout_sessions
  for select using (auth.uid() = user_id);

drop policy if exists "Users insert their workout sessions" on public.workout_sessions;
create policy "Users insert their workout sessions" on public.workout_sessions
  for insert with check (auth.uid() = user_id);

-- Preserve existing log history. Rows created before this migration are shown as
-- partial sessions until the user completes future workouts via the RPC below.
insert into public.workout_sessions (user_id, session_date, cycle_day, status, total_reps)
select user_id, logged_date, min(cycle_day), 'partial', sum(reps)
from public.workout_logs
group by user_id, logged_date
on conflict (user_id, session_date) do nothing;

create or replace function public.complete_workout_day(p_session_date date)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_state public.user_state%rowtype;
  v_progress public.user_progress%rowtype;
  v_total integer;
  v_next_day smallint;
  v_status text;
  v_new_streak integer;
  v_new_target integer;
  v_elevated jsonb := '[]'::jsonb;
begin
  if v_user_id is null then
    raise exception 'Потрібна авторизація.';
  end if;

  -- A cycle can only be completed for the current Kyiv calendar day. This keeps
  -- a stale browser tab (or a manually crafted RPC request) from advancing a
  -- later cycle with yesterday's data.
  if p_session_date <> (now() at time zone 'Europe/Kyiv')::date then
    raise exception 'Завершити можна лише поточний день.';
  end if;

  -- Locks the user's state row. Concurrent requests from a phone and desktop
  -- then run one at a time instead of advancing the cycle twice.
  select * into v_state
  from public.user_state
  where user_id = v_user_id
  for update;

  if not found then
    raise exception 'Стан користувача не знайдено.';
  end if;

  if exists (
    select 1 from public.workout_sessions
    where user_id = v_user_id and session_date = p_session_date
      and status in ('completed', 'recovery')
  ) then
    raise exception 'Цей день уже завершено.';
  end if;

  if v_state.current_cycle_day = 4 then
    v_status := 'recovery';
  else
    v_status := 'completed';
    for v_progress in
      select * from public.user_progress
      where user_id = v_user_id
        and exercise_key = any(
          case v_state.current_cycle_day
            when 1 then array['pushups', 'dips']
            when 2 then array['pullups', 'abs']
            when 3 then array['squats', 'abs']
          end
        )
      for update
    loop
      select coalesce(sum(reps), 0) into v_total
      from public.workout_logs
      where user_id = v_user_id
        and logged_date = p_session_date
        and cycle_day = v_state.current_cycle_day
        and exercise_key = v_progress.exercise_key;

      if v_total < v_progress.daily_target then
        raise exception 'Не виконано ціль для вправи %.', v_progress.exercise_key;
      end if;

      if v_state.auto_progression then
        if v_progress.consecutive_completions + 1 >= 2 then
          v_new_target := v_progress.daily_target + v_progress.step_increment;
          update public.user_progress
          set daily_target = v_new_target,
              set_size = greatest(1, round(v_new_target::numeric / 5)::integer),
              consecutive_completions = 0
          where id = v_progress.id;
          v_elevated := v_elevated || jsonb_build_array(jsonb_build_object(
            'exercise_key', v_progress.exercise_key,
            'daily_target', v_new_target
          ));
        else
          update public.user_progress
          set consecutive_completions = consecutive_completions + 1
          where id = v_progress.id;
        end if;
      end if;
    end loop;
  end if;

  select coalesce(sum(reps), 0) into v_total
  from public.workout_logs
  where user_id = v_user_id
    and logged_date = p_session_date
    and cycle_day = v_state.current_cycle_day;

  insert into public.workout_sessions (
    user_id, session_date, cycle_day, status, total_reps, completed_at
  ) values (
    v_user_id, p_session_date, v_state.current_cycle_day, v_status, v_total, now()
  ) on conflict (user_id, session_date) do update
    set cycle_day = excluded.cycle_day,
        status = excluded.status,
        total_reps = excluded.total_reps,
        completed_at = excluded.completed_at;

  v_next_day := case when v_state.current_cycle_day = 4 then 1 else v_state.current_cycle_day + 1 end;
  v_new_streak := case
    when v_state.last_completed_date = p_session_date - 1 then v_state.streak_days + 1
    else 1
  end;

  update public.user_state
  set current_cycle_day = v_next_day,
      streak_days = v_new_streak,
      last_completed_date = p_session_date
  where user_id = v_user_id;

  return jsonb_build_object(
    'next_cycle_day', v_next_day,
    'streak_days', v_new_streak,
    'elevated', v_elevated,
    'status', v_status
  );
end;
$$;

grant execute on function public.complete_workout_day(date) to authenticated;

alter publication supabase_realtime add table public.workout_sessions;
