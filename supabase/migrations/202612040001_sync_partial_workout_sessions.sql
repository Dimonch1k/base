insert into public.workout_sessions (
  user_id, session_date, cycle_day, status, total_reps
)
select user_id, logged_date, min(cycle_day), 'partial', sum(reps)
from public.workout_logs
group by user_id, logged_date
on conflict (user_id, session_date) do update
  set cycle_day = excluded.cycle_day,
      total_reps = excluded.total_reps
  where workout_sessions.status = 'partial';

create or replace function public.sync_partial_workout_session()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_cycle_day smallint;
  v_total_reps integer;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    select min(cycle_day)::smallint, coalesce(sum(reps), 0)::integer
    into v_cycle_day, v_total_reps
    from public.workout_logs
    where user_id = old.user_id
      and logged_date = old.logged_date;

    if v_cycle_day is null then
      update public.workout_sessions 
      set total_reps = 0
      where user_id = old.user_id
        and session_date = old.logged_date
        and status = 'partial';
    else
      insert into public.workout_sessions (
        user_id, session_date, cycle_day, status, total_reps
      ) values (
        old.user_id, old.logged_date, v_cycle_day, 'partial', v_total_reps
      ) on conflict (user_id, session_date) do update
        set cycle_day = excluded.cycle_day,
            status = 'partial',
            total_reps = excluded.total_reps
        where workout_sessions.status not in ('completed', 'recovery');
    end if;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    select min(cycle_day)::smallint, coalesce(sum(reps), 0)::integer
    into v_cycle_day, v_total_reps
    from public.workout_logs
    where user_id = new.user_id
      and logged_date = new.logged_date;

    if v_cycle_day is not null then
      insert into public.workout_sessions (
        user_id, session_date, cycle_day, status, total_reps
      ) values (
        new.user_id, new.logged_date, v_cycle_day, 'partial', v_total_reps
      ) on conflict (user_id, session_date) do update
        set cycle_day = excluded.cycle_day,
            status = 'partial',
            total_reps = excluded.total_reps
        where workout_sessions.status not in ('completed', 'recovery');
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_partial_workout_session on public.workout_logs;
create trigger sync_partial_workout_session
after insert or update or delete on public.workout_logs
for each row execute function public.sync_partial_workout_session();
