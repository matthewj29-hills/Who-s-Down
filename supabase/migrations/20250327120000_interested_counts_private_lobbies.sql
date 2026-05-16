-- Public interested counts (events + lobbies), private live lobbies (mirror events)

-- 1. Interested counts on events (maintained with RSVP count refresh)
alter table public.events add column if not exists interested_count int not null default 0 check (interested_count >= 0);

-- 2. Interested counts + visibility on live lobbies
alter table public.live_lobbies add column if not exists interested_count int not null default 0 check (interested_count >= 0);
alter table public.live_lobbies add column if not exists visibility text;
alter table public.live_lobbies add column if not exists invite_permission text;

update public.live_lobbies set visibility = 'school-only' where visibility is null;
update public.live_lobbies set invite_permission = 'host_only' where invite_permission is null;

alter table public.live_lobbies alter column visibility set not null;
alter table public.live_lobbies alter column invite_permission set not null;

alter table public.live_lobbies drop constraint if exists live_lobbies_visibility_check;
alter table public.live_lobbies add constraint live_lobbies_visibility_check
  check (visibility in ('public', 'school-only', 'private'));

alter table public.live_lobbies drop constraint if exists live_lobbies_invite_permission_check;
alter table public.live_lobbies add constraint live_lobbies_invite_permission_check
  check (invite_permission in ('host_only', 'any_invitee'));

alter table public.live_lobbies alter column visibility set default 'school-only';
alter table public.live_lobbies alter column invite_permission set default 'host_only';

comment on column public.live_lobbies.visibility is 'public / school-only / private (invite-only)';
comment on column public.live_lobbies.invite_permission is 'For private: host_only or any_invitee can invite friends';

-- 3. Refresh event counts: going + interested
create or replace function public.refresh_event_rsvp_count(p_event_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  going_count int;
  interested_cnt int;
begin
  select count(*)::int into going_count
  from public.event_rsvps
  where event_id = p_event_id and status = 'going';

  select count(*)::int into interested_cnt
  from public.event_rsvps
  where event_id = p_event_id and status = 'interested';

  update public.events
  set
    current_rsvp_count = going_count,
    interested_count = interested_cnt,
    status = case
      when status = 'cancelled' then status
      when going_count >= max_capacity then 'full'
      else 'upcoming'
    end
  where id = p_event_id;
end;
$$;

-- Backfill event interested_count
update public.events e
set interested_count = coalesce((
  select count(*)::int from public.event_rsvps er
  where er.event_id = e.id and er.status = 'interested'
), 0);

-- 4. Lobby interested count trigger
create or replace function public.refresh_lobby_interested_count(p_lobby_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  c int;
begin
  select count(*)::int into c from public.lobby_interested where lobby_id = p_lobby_id;
  update public.live_lobbies set interested_count = c where id = p_lobby_id;
end;
$$;

create or replace function public.trg_lobby_interested_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_lobby_interested_count(old.lobby_id);
  else
    perform public.refresh_lobby_interested_count(new.lobby_id);
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists lobby_interested_after_ins_del on public.lobby_interested;
create trigger lobby_interested_after_ins_del
after insert or delete on public.lobby_interested
for each row execute function public.trg_lobby_interested_after_change();

-- Backfill lobby interested_count
update public.live_lobbies l
set interested_count = coalesce((
  select count(*)::int from public.lobby_interested li where li.lobby_id = l.id
), 0);

-- 5. RLS helpers (avoid infinite recursion: live_lobbies policy must not subquery lobby_invites
--    under normal RLS, because lobby_invites_select subqueries live_lobbies)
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

-- 6. Lobby invites policies (host check via helper — no live_lobbies RLS re-entry)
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
