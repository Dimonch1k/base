create table if not exists public.user_workout_plan (
  user_id uuid primary key references auth.users(id) on delete cascade,
  routine jsonb not null default '{
    "1": [
      {"exercise_key": "pushups", "enabled": true},
      {"exercise_key": "pullups", "enabled": true}
    ],
    "2": [
      {"exercise_key": "pushups", "enabled": true},
      {"exercise_key": "abs", "enabled": true}
    ],
    "3": [
      {"exercise_key": "pushups", "enabled": true},
      {"exercise_key": "squats", "enabled": true}
    ],
    "4": []
  }'::jsonb,
  check (jsonb_typeof(routine) = 'object')
);

alter table public.user_workout_plan enable row level security;

drop policy if exists "Users manage their workout plan" on public.user_workout_plan;
create policy "Users manage their workout plan" on public.user_workout_plan
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into public.user_workout_plan (user_id)
select user_id
from public.user_state
on conflict (user_id) do nothing;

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
  v_routine jsonb;
  v_required_exercises text[];
begin
  if v_user_id is null then
    raise exception 'Потрібна авторизація.';
  end if;

  if p_session_date <> (now() at time zone 'Europe/Kyiv')::date then
    raise exception 'Завершити можна лише поточний день.';
  end if;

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

    select routine into v_routine
    from public.user_workout_plan
    where user_id = v_user_id;

    if v_routine is null then
      v_routine := '{
        "1": [
          {"exercise_key": "pushups", "enabled": true},
          {"exercise_key": "pullups", "enabled": true}
        ],
        "2": [
          {"exercise_key": "pushups", "enabled": true},
          {"exercise_key": "abs", "enabled": true}
        ],
        "3": [
          {"exercise_key": "pushups", "enabled": true},
          {"exercise_key": "squats", "enabled": true}
        ],
        "4": []
      }'::jsonb;
    end if;

    select coalesce(
      array_agg(item.exercise->>'exercise_key' order by item.ordinality),
      array[]::text[]
    ) into v_required_exercises
    from jsonb_array_elements(v_routine -> v_state.current_cycle_day::text)
      with ordinality as item(exercise, ordinality)
    where item.exercise->>'enabled' = 'true'
      and item.exercise->>'exercise_key' = any(
        array['pushups', 'dips', 'pullups', 'squats', 'abs']
      );

    for v_progress in
      select * from public.user_progress
      where user_id = v_user_id
        and exercise_key = any(v_required_exercises)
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

alter publication supabase_realtime add table public.user_workout_plan;
