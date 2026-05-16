-- =============================================================================
-- Fix: event_invites RLS infinite recursion
-- =============================================================================
-- Root cause: the "event_invites_insert_friends" policy (20250326120000) had a
-- subquery that joined event_invites while *inserting* into event_invites.
-- Postgres re-evaluates RLS on every table it touches in a policy subquery,
-- so this created infinite recursion → every insert silently returned an error
-- → the UI showed "No new invites (may already exist)" even on the first send.
--
-- Fix: same SECURITY DEFINER / row_security=off helper-function pattern that
-- was applied to lobby_invites in migrations 20250327140000 and 20250328100000.
-- =============================================================================

-- 1. Helper: is this user already an invitee for this event?
--    SECURITY DEFINER + row_security=off means it reads event_invites without
--    triggering RLS, breaking the recursion loop.
create or replace function public.event_invitee_exists(p_event uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.event_invites ei
    where ei.event_id = p_event
      and ei.invitee_id = p_user
  );
$$;

-- 2. Helper: is this user allowed to send invites for this event?
--    Allowed when:
--      (a) user is the event host, OR
--      (b) event is private + invite_permission='any_invitee' AND user is already invited
--    Same row_security=off trick to avoid any cross-table RLS recursion.
create or replace function public.event_inviter_may_invite(p_event uuid, p_inviter uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.events e
    where e.id = p_event
      and e.host_user_id = p_inviter
  )
  or exists (
    select 1
    from public.events e
    join public.event_invites ei
      on ei.event_id = e.id
      and ei.invitee_id = p_inviter
    where e.id = p_event
      and e.visibility = 'private'
      and e.invite_permission = 'any_invitee'
  );
$$;

grant execute on function public.event_invitee_exists(uuid, uuid) to authenticated;
grant execute on function public.event_inviter_may_invite(uuid, uuid) to authenticated;

-- 3. Trigger: always stamp inviter_id = auth.uid() on insert.
--    This mirrors trg_lobby_invites_set_inviter (20250328100000).
--    The client still sends inviter_id but the trigger overwrites it, so
--    there is no mismatch between the client-supplied value and the session uid.
create or replace function public.trg_event_invites_set_inviter()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Must be authenticated to create an event invite';
  end if;
  new.inviter_id := auth.uid();
  return new;
end;
$$;

drop trigger if exists event_invites_set_inviter on public.event_invites;
create trigger event_invites_set_inviter
  before insert on public.event_invites
  for each row
  execute function public.trg_event_invites_set_inviter();

-- 4. Replace the recursive insert policy with a clean, helper-based version.
--    users_are_friends() already exists (created in 20250328100000_lobby_invites_inviter_trigger).
drop policy if exists "event_invites_insert_friends" on public.event_invites;
create policy "event_invites_insert_friends"
  on public.event_invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and public.users_are_friends(auth.uid(), invitee_id)
    and public.event_inviter_may_invite(event_id, auth.uid())
  );
