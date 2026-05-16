-- Break infinite RLS recursion: live_lobbies policy queried lobby_invites, whose policy
-- queried live_lobbies again. Use SECURITY DEFINER helpers with row_security off.

create or replace function public.lobby_invitee_exists(p_lobby uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.lobby_invites li
    where li.lobby_id = p_lobby and li.invitee_id = p_user
  );
$$;

create or replace function public.lobby_user_is_host(p_lobby uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.live_lobbies l
    where l.id = p_lobby and l.host_user_id = p_user
  );
$$;

create or replace function public.lobby_inviter_may_invite(p_lobby uuid, p_inviter uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.live_lobbies l
    where l.id = p_lobby and l.host_user_id = p_inviter
  )
  or exists (
    select 1
    from public.live_lobbies l
    join public.lobby_invites li on li.lobby_id = l.id and li.invitee_id = p_inviter
    where l.id = p_lobby and l.visibility = 'private' and l.invite_permission = 'any_invitee'
  );
$$;

grant execute on function public.lobby_invitee_exists(uuid, uuid) to authenticated;
grant execute on function public.lobby_user_is_host(uuid, uuid) to authenticated;
grant execute on function public.lobby_inviter_may_invite(uuid, uuid) to authenticated;

drop policy if exists "lobbies_select_visible" on public.live_lobbies;
create policy "lobbies_select_visible"
  on public.live_lobbies for select to authenticated
  using (
    public.is_admin()
    or host_user_id = auth.uid()
    or (
      not is_hidden
      and (
        visibility in ('public', 'school-only')
        or (
          visibility = 'private'
          and public.lobby_invitee_exists(id, auth.uid())
        )
      )
    )
  );

drop policy if exists "lobby_invites_select" on public.lobby_invites;
create policy "lobby_invites_select"
  on public.lobby_invites for select to authenticated
  using (
    invitee_id = auth.uid()
    or inviter_id = auth.uid()
    or public.lobby_user_is_host(lobby_id, auth.uid())
  );

drop policy if exists "lobby_invites_insert_friends" on public.lobby_invites;
create policy "lobby_invites_insert_friends"
  on public.lobby_invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and exists (
      select 1 from public.friendships f
      where f.user_low = least(inviter_id, invitee_id)
        and f.user_high = greatest(inviter_id, invitee_id)
    )
    and public.lobby_inviter_may_invite(lobby_id, auth.uid())
  );
