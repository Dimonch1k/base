-- A historical partial session may be completed later. RLS still limits this
-- update to the authenticated owner's own row.
drop policy if exists "Users update their workout sessions" on public.workout_sessions;
create policy "Users update their workout sessions" on public.workout_sessions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
