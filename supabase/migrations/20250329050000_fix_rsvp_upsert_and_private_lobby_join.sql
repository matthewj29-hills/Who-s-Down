-- =============================================================================
-- Fix 1: event_rsvps UPDATE policy missing explicit WITH CHECK
-- =============================================================================
-- Root cause: event_rsvps_update_self only had a USING clause, no WITH CHECK.
-- In PostgreSQL, when a policy has USING but no WITH CHECK, the USING expression
-- is used for both filtering AND as the implicit WITH CHECK. However, Supabase's
-- upsert (INSERT ... ON CONFLICT DO UPDATE) evaluates the UPDATE policy's WITH
-- CHECK on the new row being written, and some PostgREST versions raise
-- "new row violates row-level security" when no explicit WITH CHECK is set,
-- even when the implicit check would pass.
--
-- Fix: make the WITH CHECK explicit and identical to USING.
-- =============================================================================

drop policy if exists "event_rsvps_update_self" on public.event_rsvps;
create policy "event_rsvps_update_self"
  on public.event_rsvps for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());


-- =============================================================================
-- Fix 2: lobby_participants INSERT must enforce private lobby access at DB level
-- =============================================================================
-- Root cause: lobby_participants_insert_self only checked user_id = auth.uid().
-- The SELECT policy (lobbies_select_visible) already prevents non-invited users
-- from seeing private lobby pages, but without a DB-level check on INSERT, a
-- direct API call could bypass the UI and join any private lobby.
--
-- Fix: SECURITY DEFINER helper checks lobby visibility + invite status, then
-- the INSERT policy uses it — same defense-in-depth pattern as lobby_invites.
-- =============================================================================

-- Helper: is this user allowed to join this lobby?
-- Returns true when:
--   (a) lobby is public or school-only, OR
--   (b) user is the host, OR
--   (c) lobby is private AND user has a lobby_invite
create or replace function public.lobby_user_may_join(p_lobby uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.live_lobbies l
    where l.id = p_lobby
      and l.is_active = true
      and (
        l.visibility in ('public', 'school-only')
        or l.host_user_id = p_user
        or (
          l.visibility = 'private'
          and exists (
            select 1 from public.lobby_invites li
            where li.lobby_id = p_lobby
              and li.invitee_id = p_user
          )
        )
      )
  );
$$;

grant execute on function public.lobby_user_may_join(uuid, uuid) to authenticated;

drop policy if exists "lobby_participants_insert_self" on public.lobby_participants;
create policy "lobby_participants_insert_self"
  on public.lobby_participants for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.lobby_user_may_join(lobby_id, auth.uid())
  );
