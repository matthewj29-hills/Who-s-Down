-- Private events (invite-only), invite permissions, interested status for events and lobbies

-- 1. Extend events: private visibility + invite permission
alter table public.events drop constraint if exists events_visibility_check;
alter table public.events add constraint events_visibility_check
  check (visibility in ('public', 'school-only', 'private'));

alter table public.events add column if not exists invite_permission text not null default 'host_only'
  check (invite_permission in ('host_only', 'any_invitee'));
comment on column public.events.invite_permission is 'For private events: who can invite others. host_only = only host; any_invitee = anyone invited can invite.';

-- 2. Event RSVPs: add 'interested' status
alter table public.event_rsvps drop constraint if exists event_rsvps_status_check;
alter table public.event_rsvps add constraint event_rsvps_status_check
  check (status in ('going', 'waitlist', 'interested'));

-- 3. Lobby interested (separate from participants - who actually joined)
create table public.lobby_interested (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public.live_lobbies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (lobby_id, user_id)
);
create index lobby_interested_lobby_idx on public.lobby_interested (lobby_id);
create index lobby_interested_user_idx on public.lobby_interested (user_id);

alter table public.lobby_interested enable row level security;
create policy "lobby_interested_select" on public.lobby_interested for select to authenticated using (true);
create policy "lobby_interested_insert_own" on public.lobby_interested for insert to authenticated with check (user_id = auth.uid());
create policy "lobby_interested_delete_own" on public.lobby_interested for delete to authenticated using (user_id = auth.uid());

-- 4. Event invites: for private events with invite_permission='any_invitee', allow invitees to invite
drop policy if exists "event_invites_insert_friends" on public.event_invites;
create policy "event_invites_insert_friends"
  on public.event_invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and exists (
      select 1 from public.friendships f
      where f.user_low = least(inviter_id, invitee_id)
        and f.user_high = greatest(inviter_id, invitee_id)
    )
    and (
      exists (select 1 from public.events e where e.id = event_id and e.host_user_id = auth.uid())
      or exists (
        select 1 from public.events e
        join public.event_invites ei on ei.event_id = e.id and ei.invitee_id = auth.uid()
        where e.id = event_id and e.visibility = 'private' and e.invite_permission = 'any_invitee'
      )
    )
  );

-- 6. Avatar color for profiles (when no avatar_url)
alter table public.profiles add column if not exists avatar_color text;
comment on column public.profiles.avatar_color is 'Hex color for avatar fallback when no photo, e.g. #3b82f6';

-- 7. handle_new_user: support avatar_color from signup metadata
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, username, avatar_color)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    public.generate_username_from_email(new.email, new.id),
    nullif(trim(new.raw_user_meta_data->>'avatar_color'), '')
  );
  return new;
end;
$$;

-- 5. Reputation: 'interested' does NOT count (only 'going' RSVPs count)
-- The existing recompute_reputation already filters er.status = 'going', so no change needed.
