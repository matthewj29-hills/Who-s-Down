-- Campus social MVP — initial schema, RLS, storage policies
-- Run via Supabase CLI or SQL Editor (Dashboard)

-- Extensions
create extension if not exists "uuid-ossp";

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  username text not null unique,
  email text,
  avatar_url text,
  bio text default '',
  year_in_school text,
  organization_name text,
  is_admin boolean not null default false,
  is_disabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_username_idx on public.profiles (username);

-- Events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null,
  subcategory text,
  host_type text not null default 'individual' check (host_type in ('individual', 'organization')),
  host_user_id uuid not null references public.profiles (id) on delete cascade,
  host_display_name text not null,
  organization_name text,
  cover_image_url text,
  location_name text not null default '',
  location_details text,
  event_date date not null,
  start_time time not null,
  end_time time,
  timezone text not null default 'America/New_York',
  max_capacity int not null default 50 check (max_capacity > 0),
  allow_waitlist boolean not null default true,
  current_rsvp_count int not null default 0 check (current_rsvp_count >= 0),
  cost_label text not null default 'Free',
  dress_code text,
  bring_items text,
  tags text[] not null default '{}',
  visibility text not null default 'school-only' check (visibility in ('public', 'school-only')),
  comments_enabled boolean not null default true,
  status text not null default 'upcoming' check (status in ('upcoming', 'full', 'cancelled', 'completed')),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_event_date_idx on public.events (event_date);
create index events_category_idx on public.events (category);
create index events_host_idx on public.events (host_user_id);
create index events_status_idx on public.events (status);

-- Event RSVPs
create table public.event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'going' check (status in ('going', 'waitlist')),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index event_rsvps_event_idx on public.event_rsvps (event_id);
create index event_rsvps_user_idx on public.event_rsvps (user_id);

-- Event comments
create table public.event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index event_comments_event_idx on public.event_comments (event_id);

-- Live lobbies
create table public.live_lobbies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null default '',
  host_user_id uuid not null references public.profiles (id) on delete cascade,
  host_display_name text not null,
  location_name text not null default '',
  starts_at timestamptz not null,
  end_at timestamptz not null,
  max_people int not null default 6 check (max_people > 0),
  current_join_count int not null default 0 check (current_join_count >= 0),
  skill_level text check (skill_level is null or skill_level in ('beginner', 'intermediate', 'competitive')),
  requirements text,
  contact_visibility text not null default 'username_only'
    check (contact_visibility in ('none', 'username_only', 'email_visible')),
  is_active boolean not null default true,
  status text not null default 'forming'
    check (status in ('forming', 'almost_full', 'full', 'live', 'ended')),
  tags text[] not null default '{}',
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index live_lobbies_starts_idx on public.live_lobbies (starts_at);
create index live_lobbies_category_idx on public.live_lobbies (category);
create index live_lobbies_host_idx on public.live_lobbies (host_user_id);

-- Lobby participants
create table public.lobby_participants (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public.live_lobbies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (lobby_id, user_id)
);

create index lobby_participants_lobby_idx on public.lobby_participants (lobby_id);

-- Lobby comments
create table public.lobby_comments (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public.live_lobbies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index lobby_comments_lobby_idx on public.lobby_comments (lobby_id);

-- Feed posts
create table public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null references public.profiles (id) on delete cascade,
  author_display_name text not null,
  title text,
  body_text text not null default '',
  media_urls text[] not null default '{}',
  post_type text not null default 'text' check (post_type in ('text', 'image', 'mixed')),
  category text not null default 'General',
  tags text[] not null default '{}',
  upvote_count int not null default 0,
  downvote_count int not null default 0,
  score int not null default 0,
  comment_count int not null default 0,
  is_deleted boolean not null default false,
  is_hidden boolean not null default false,
  is_reported boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index feed_posts_created_idx on public.feed_posts (created_at desc);
create index feed_posts_score_idx on public.feed_posts (score desc);
create index feed_posts_category_idx on public.feed_posts (category);

-- Feed votes
create table public.feed_votes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  vote text not null check (vote in ('up', 'down')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index feed_votes_post_idx on public.feed_votes (post_id);

-- Feed comments
create table public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index feed_comments_post_idx on public.feed_comments (post_id);

-- Reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('feed_post', 'feed_comment', 'event', 'event_comment', 'lobby', 'lobby_comment')),
  target_id uuid not null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index reports_status_idx on public.reports (status);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();
create trigger event_comments_updated_at before update on public.event_comments
  for each row execute function public.set_updated_at();
create trigger live_lobbies_updated_at before update on public.live_lobbies
  for each row execute function public.set_updated_at();
create trigger feed_posts_updated_at before update on public.feed_posts
  for each row execute function public.set_updated_at();
create trigger feed_comments_updated_at before update on public.feed_comments
  for each row execute function public.set_updated_at();

-- Username helper
create or replace function public.generate_username_from_email(p_email text, p_id uuid)
returns text language plpgsql as $$
declare
  base text;
  candidate text;
  n int := 0;
begin
  base := lower(regexp_replace(split_part(p_email, '@', 1), '[^a-zA-Z0-9_]', '_', 'g'));
  if base is null or base = '' then
    base := 'student';
  end if;
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := base || '_' || substr(replace(p_id::text, '-', ''), 1, 6) || n::text;
  end loop;
  return candidate;
end;
$$;

-- Auto profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, username)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    public.generate_username_from_email(new.email, new.id)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RSVP count maintenance
create or replace function public.refresh_event_rsvp_count(p_event_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  going_count int;
begin
  select count(*)::int into going_count
  from public.event_rsvps
  where event_id = p_event_id and status = 'going';

  update public.events
  set
    current_rsvp_count = going_count,
    status = case
      when status = 'cancelled' then status
      when going_count >= max_capacity then 'full'
      else 'upcoming'
    end
  where id = p_event_id;
end;
$$;

create or replace function public.trg_event_rsvp_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_event_rsvp_count(old.event_id);
  else
    perform public.refresh_event_rsvp_count(new.event_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger event_rsvps_after_ins_upd_del
after insert or update or delete on public.event_rsvps
for each row execute function public.trg_event_rsvp_after_change();

-- Lobby join count
create or replace function public.refresh_lobby_join_count(p_lobby_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  c int := 0;
  mx int := 1;
  st text;
begin
  select l.max_people into mx from public.live_lobbies l where l.id = p_lobby_id;
  if mx is null then return; end if;

  select count(*)::int into c from public.lobby_participants where lobby_id = p_lobby_id;

  st := case
    when c >= mx then 'full'
    when c >= greatest(mx - 1, 1) then 'almost_full'
    else 'forming'
  end;

  update public.live_lobbies
  set current_join_count = c, status = st
  where id = p_lobby_id;
end;
$$;

create or replace function public.trg_lobby_participant_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_lobby_join_count(old.lobby_id);
  else
    perform public.refresh_lobby_join_count(new.lobby_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger lobby_participants_after_ins_del
after insert or delete on public.lobby_participants
for each row execute function public.trg_lobby_participant_after_change();

-- Feed comment count
create or replace function public.refresh_feed_comment_count(p_post_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.feed_posts
  set comment_count = (
    select count(*)::int from public.feed_comments
    where post_id = p_post_id and not is_hidden
  )
  where id = p_post_id;
end;
$$;

create or replace function public.trg_feed_comment_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_feed_comment_count(old.post_id);
  else
    perform public.refresh_feed_comment_count(new.post_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger feed_comments_after_ins_del
after insert or delete on public.feed_comments
for each row execute function public.trg_feed_comment_after_change();

-- Vote score
create or replace function public.refresh_feed_vote_counts(p_post_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  u int;
  d int;
begin
  select
    count(*) filter (where vote = 'up')::int,
    count(*) filter (where vote = 'down')::int
  into u, d
  from public.feed_votes
  where post_id = p_post_id;

  update public.feed_posts
  set upvote_count = coalesce(u, 0), downvote_count = coalesce(d, 0), score = coalesce(u, 0) - coalesce(d, 0)
  where id = p_post_id;
end;
$$;

create or replace function public.trg_feed_vote_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_feed_vote_counts(old.post_id);
  else
    perform public.refresh_feed_vote_counts(new.post_id);
  end if;
  return coalesce(new, old);
end;
$$;

create trigger feed_votes_after_ins_upd_del
after insert or update or delete on public.feed_votes
for each row execute function public.trg_feed_vote_after_change();

-- RLS
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.event_comments enable row level security;
alter table public.live_lobbies enable row level security;
alter table public.lobby_participants enable row level security;
alter table public.lobby_comments enable row level security;
alter table public.feed_posts enable row level security;
alter table public.feed_votes enable row level security;
alter table public.feed_comments enable row level security;
alter table public.reports enable row level security;

-- Helper: is admin
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Profiles policies
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (not is_disabled or auth.uid() = id or public.is_admin());

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Events
create policy "events_select_visible"
  on public.events for select
  to authenticated
  using (
    public.is_admin()
    or host_user_id = auth.uid()
    or (
      not is_hidden
      and (status <> 'cancelled' or host_user_id = auth.uid())
    )
  );

create policy "events_insert_authenticated"
  on public.events for insert
  to authenticated
  with check (host_user_id = auth.uid());

create policy "events_update_owner_or_admin"
  on public.events for update
  to authenticated
  using (host_user_id = auth.uid() or public.is_admin());

create policy "events_delete_owner_or_admin"
  on public.events for delete
  to authenticated
  using (host_user_id = auth.uid() or public.is_admin());

-- Event RSVPs
create policy "event_rsvps_select_authenticated"
  on public.event_rsvps for select to authenticated using (true);

create policy "event_rsvps_insert_self"
  on public.event_rsvps for insert to authenticated
  with check (user_id = auth.uid());

create policy "event_rsvps_delete_self"
  on public.event_rsvps for delete to authenticated
  using (user_id = auth.uid());

create policy "event_rsvps_update_self"
  on public.event_rsvps for update to authenticated
  using (user_id = auth.uid());

-- Event comments
create policy "event_comments_select"
  on public.event_comments for select to authenticated
  using (not is_hidden or user_id = auth.uid() or public.is_admin());

create policy "event_comments_insert"
  on public.event_comments for insert to authenticated
  with check (user_id = auth.uid());

create policy "event_comments_update_own"
  on public.event_comments for update to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "event_comments_delete_own"
  on public.event_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Lobbies
create policy "lobbies_select_visible"
  on public.live_lobbies for select to authenticated
  using (not is_hidden or host_user_id = auth.uid() or public.is_admin());

create policy "lobbies_insert"
  on public.live_lobbies for insert to authenticated
  with check (host_user_id = auth.uid());

create policy "lobbies_update"
  on public.live_lobbies for update to authenticated
  using (host_user_id = auth.uid() or public.is_admin());

create policy "lobbies_delete"
  on public.live_lobbies for delete to authenticated
  using (host_user_id = auth.uid() or public.is_admin());

-- Lobby participants
create policy "lobby_participants_select"
  on public.lobby_participants for select to authenticated using (true);

create policy "lobby_participants_insert_self"
  on public.lobby_participants for insert to authenticated
  with check (user_id = auth.uid());

create policy "lobby_participants_delete_self"
  on public.lobby_participants for delete to authenticated
  using (user_id = auth.uid());

-- Lobby comments
create policy "lobby_comments_select"
  on public.lobby_comments for select to authenticated
  using (not is_hidden or user_id = auth.uid() or public.is_admin());

create policy "lobby_comments_insert"
  on public.lobby_comments for insert to authenticated
  with check (user_id = auth.uid());

create policy "lobby_comments_update_own"
  on public.lobby_comments for update to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "lobby_comments_delete_own"
  on public.lobby_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Feed posts
create policy "feed_posts_select"
  on public.feed_posts for select to authenticated
  using ((not is_deleted and not is_hidden) or author_user_id = auth.uid() or public.is_admin());

create policy "feed_posts_insert"
  on public.feed_posts for insert to authenticated
  with check (author_user_id = auth.uid());

create policy "feed_posts_update_own"
  on public.feed_posts for update to authenticated
  using (author_user_id = auth.uid() or public.is_admin());

create policy "feed_posts_delete_own"
  on public.feed_posts for delete to authenticated
  using (author_user_id = auth.uid() or public.is_admin());

-- Feed votes
create policy "feed_votes_select"
  on public.feed_votes for select to authenticated using (true);

create policy "feed_votes_upsert_self"
  on public.feed_votes for insert to authenticated
  with check (user_id = auth.uid());

create policy "feed_votes_update_self"
  on public.feed_votes for update to authenticated
  using (user_id = auth.uid());

create policy "feed_votes_delete_self"
  on public.feed_votes for delete to authenticated
  using (user_id = auth.uid());

-- Feed comments
create policy "feed_comments_select"
  on public.feed_comments for select to authenticated
  using (not is_hidden or user_id = auth.uid() or public.is_admin());

create policy "feed_comments_insert"
  on public.feed_comments for insert to authenticated
  with check (user_id = auth.uid());

create policy "feed_comments_update_own"
  on public.feed_comments for update to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "feed_comments_delete_own"
  on public.feed_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Reports
create policy "reports_insert"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

create policy "reports_select_admin"
  on public.reports for select to authenticated
  using (public.is_admin() or reporter_id = auth.uid());

create policy "reports_update_admin"
  on public.reports for update to authenticated
  using (public.is_admin());

-- Storage bucket (run in Dashboard or add via migration if storage API available)
insert into storage.buckets (id, name, public)
values ('campus-media', 'campus-media', true)
on conflict (id) do nothing;

create policy "campus_media_read"
  on storage.objects for select
  to authenticated, anon
  using (bucket_id = 'campus-media');

create policy "campus_media_upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'campus-media' and auth.uid() is not null);

create policy "campus_media_update_own"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'campus-media' and owner = auth.uid());

create policy "campus_media_delete_own"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'campus-media' and owner = auth.uid());
