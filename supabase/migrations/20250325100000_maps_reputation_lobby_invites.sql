-- Optional map address, reputation score, lobby friend invites, recompute + triggers

alter table public.profiles
  add column if not exists reputation_score int not null default 0;

alter table public.events
  add column if not exists map_address text;

alter table public.live_lobbies
  add column if not exists map_address text;

create table public.lobby_invites (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public.live_lobbies (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (lobby_id, invitee_id),
  check (inviter_id <> invitee_id)
);

create index lobby_invites_invitee_idx on public.lobby_invites (invitee_id);
create index lobby_invites_lobby_idx on public.lobby_invites (lobby_id);

alter table public.lobby_invites enable row level security;

create policy "lobby_invites_select"
  on public.lobby_invites for select to authenticated
  using (
    invitee_id = auth.uid()
    or inviter_id = auth.uid()
    or exists (
      select 1 from public.live_lobbies l
      where l.id = lobby_id and l.host_user_id = auth.uid()
    )
  );

create policy "lobby_invites_insert_friends"
  on public.lobby_invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and exists (
      select 1 from public.friendships f
      where f.user_low = least(inviter_id, invitee_id)
        and f.user_high = greatest(inviter_id, invitee_id)
    )
  );

create policy "lobby_invites_delete_own"
  on public.lobby_invites for delete to authenticated
  using (inviter_id = auth.uid() or invitee_id = auth.uid());

-- Reputation: hosting past events, past RSVPs, capped posts, past lobbies with 2+ joins. Comments excluded.
create or replace function public.recompute_reputation(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pts int := 0;
  h int;
  r int;
  pc int;
  po int;
  lh int;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select count(*)::int into h
  from public.events
  where host_user_id = p_user
    and not is_hidden
    and status <> 'cancelled'
    and event_date < current_date;

  select count(*)::int into r
  from public.event_rsvps er
  join public.events e on e.id = er.event_id
  where er.user_id = p_user
    and er.status = 'going'
    and e.status <> 'cancelled'
    and not e.is_hidden
    and e.event_date < current_date;

  select count(*)::int into pc
  from public.feed_posts
  where author_user_id = p_user and not is_deleted and not is_hidden;

  po := least(pc * 2, 40);

  select count(*)::int into lh
  from public.live_lobbies
  where host_user_id = p_user
    and not is_hidden
    and end_at < now()
    and current_join_count >= 2;

  pts := h * 12 + r * 5 + po + lh * 8;

  update public.profiles set reputation_score = greatest(pts, 0) where id = p_user;
end;
$$;

grant execute on function public.recompute_reputation(uuid) to authenticated;

create or replace function public.trg_reputation_rsvp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_reputation(old.user_id);
  else
    perform public.recompute_reputation(new.user_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger reputation_after_rsvp
after insert or update or delete on public.event_rsvps
for each row execute function public.trg_reputation_rsvp();

create or replace function public.trg_reputation_event_host()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_reputation(old.host_user_id);
  else
    perform public.recompute_reputation(new.host_user_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger reputation_after_event
after insert or update or delete on public.events
for each row execute function public.trg_reputation_event_host();

create or replace function public.trg_reputation_feed_author()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_reputation(old.author_user_id);
  else
    perform public.recompute_reputation(new.author_user_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger reputation_after_feed_post
after insert or update or delete on public.feed_posts
for each row execute function public.trg_reputation_feed_author();

create or replace function public.trg_reputation_lobby_host()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_reputation(old.host_user_id);
  else
    perform public.recompute_reputation(new.host_user_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger reputation_after_lobby
after insert or update or delete on public.live_lobbies
for each row execute function public.trg_reputation_lobby_host();
