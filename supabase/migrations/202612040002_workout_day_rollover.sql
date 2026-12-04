alter table public.user_state
  add column if not exists last_cycle_date date;

update public.user_state
set last_cycle_date = (now() at time zone 'Europe/Kyiv')::date - 1
where last_cycle_date is null;

alter table public.user_state
  alter column last_cycle_date
  set default ((now() at time zone 'Europe/Kyiv')::date - 1),
  alter column last_cycle_date set not null;

create or replace function public.process_workout_day_for_user(
  p_user_id uuid,
  p_today date
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_state public.user_state%rowtype;
  v_session_date date;
  v_cycle_day smallint;
  v_next_day smallint;
  v_total integer;
  v_exercise_total integer;
  v_status text;
  v_new_streak integer;
  v_new_target integer;
  v_all_targets_met boolean;
  v_routine jsonb;
  v_required_exercises text[];
  v_progress public.user_progress%rowtype;
begin
  select * into v_state
  from public.user_state
  where user_id = p_user_id
    and last_cycle_date < p_today - 1
  for update;

  if not found then
    return;
  end if;

  while v_state.last_cycle_date < p_today - 1 loop
    v_session_date := v_state.last_cycle_date + 1;

    if exists (
      select 1
      from public.workout_sessions
      where user_id = p_user_id
        and session_date = v_session_date
        and status in ('completed', 'recovery')
    ) then
      update public.user_state
      set last_cycle_date = v_session_date
      where user_id = p_user_id;

      v_state.last_cycle_date := v_session_date;
      continue;
    end if;

    v_cycle_day := v_state.current_cycle_day;

    select coalesce(sum(reps), 0)::integer into v_total
    from public.workout_logs
    where user_id = p_user_id
      and logged_date = v_session_date
      and cycle_day = v_cycle_day;

    if v_cycle_day = 4 then
      v_status := 'recovery';
    else
      select routine into v_routine
      from public.user_workout_plan
      where user_id = p_user_id;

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
      from jsonb_array_elements(v_routine -> v_cycle_day::text)
        with ordinality as item(exercise, ordinality)
      where item.exercise->>'enabled' = 'true'
        and item.exercise->>'exercise_key' = any(
          array['pushups', 'dips', 'pullups', 'squats', 'abs']
        );

      v_all_targets_met := true;

      for v_progress in
        select * from public.user_progress
        where user_id = p_user_id
          and exercise_key = any(v_required_exercises)
        for update
      loop
        select coalesce(sum(reps), 0)::integer into v_exercise_total
        from public.workout_logs
        where user_id = p_user_id
          and logged_date = v_session_date
          and cycle_day = v_cycle_day
          and exercise_key = v_progress.exercise_key;

        if v_exercise_total < v_progress.daily_target then
          v_all_targets_met := false;
        end if;
      end loop;

      if v_all_targets_met then
        v_status := 'completed';

        for v_progress in
          select * from public.user_progress
          where user_id = p_user_id
            and exercise_key = any(v_required_exercises)
          for update
        loop
          if v_state.auto_progression then
            if v_progress.consecutive_completions + 1 >= 2 then
              v_new_target := v_progress.daily_target + v_progress.step_increment;
              update public.user_progress
              set daily_target = v_new_target,
                  set_size = greatest(1, round(v_new_target::numeric / 5)::integer),
                  consecutive_completions = 0
              where id = v_progress.id;
            else
              update public.user_progress
              set consecutive_completions = consecutive_completions + 1
              where id = v_progress.id;
            end if;
          end if;
        end loop;
      elsif v_total > 0 then
        v_status := 'partial';
      else
        v_status := 'skipped';
      end if;
    end if;

    v_next_day := case
      when v_cycle_day = 4 then 1
      else v_cycle_day + 1
    end;

    insert into public.workout_sessions (
      user_id, session_date, cycle_day, status, total_reps, completed_at
    ) values (
      p_user_id,
      v_session_date,
      v_cycle_day,
      v_status,
      v_total,
      case when v_status in ('completed', 'recovery') then now() else null end
    ) on conflict (user_id, session_date) do update
      set cycle_day = excluded.cycle_day,
          status = excluded.status,
          total_reps = excluded.total_reps,
          completed_at = excluded.completed_at
      where workout_sessions.status not in ('completed', 'recovery');

    if v_status in ('completed', 'recovery') then
      v_new_streak := case
        when v_state.last_completed_date = v_session_date - 1
          then v_state.streak_days + 1
        else 1
      end;

      update public.user_state
      set current_cycle_day = v_next_day,
          streak_days = v_new_streak,
          last_completed_date = v_session_date,
          last_cycle_date = v_session_date
      where user_id = p_user_id;

      v_state.streak_days := v_new_streak;
      v_state.last_completed_date := v_session_date;
    else
      update public.user_state
      set current_cycle_day = v_next_day,
          streak_days = 0,
          last_cycle_date = v_session_date
      where user_id = p_user_id;

      v_state.streak_days := 0;
    end if;

    v_state.current_cycle_day := v_next_day;
    v_state.last_cycle_date := v_session_date;
  end loop;
end;
$$;

revoke all on function public.process_workout_day_for_user(uuid, date)
  from public, anon, authenticated;

create or replace function public.process_my_workout_day_rollovers()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Потрібна авторизація.';
  end if;

  perform public.process_workout_day_for_user(
    v_user_id,
    (now() at time zone 'Europe/Kyiv')::date
  );
end;
$$;

revoke all on function public.process_my_workout_day_rollovers()
  from public, anon;
grant execute on function public.process_my_workout_day_rollovers()
  to authenticated;

create or replace function public.process_all_workout_day_rollovers()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid;
  v_today date := (now() at time zone 'Europe/Kyiv')::date;
begin
  for v_user_id in
    select user_id
    from public.user_state
    where last_cycle_date < v_today - 1
  loop
    perform public.process_workout_day_for_user(v_user_id, v_today);
  end loop;
end;
$$;

revoke all on function public.process_all_workout_day_rollovers()
  from public, anon, authenticated;

create extension if not exists pg_cron;

select cron.schedule(
  'workout-day-rollover',
  '*/5 * * * *',
  'select public.process_all_workout_day_rollovers();'
);
