-- Production moderation system: phrases, strikes, blocks, appeals
-- Layered enforcement: phrase filter, toxicity scoring, strike system, user restrictions

-- Banned phrases lookup table
create table public.banned_phrases (
  id uuid primary key default gen_random_uuid(),
  phrase text not null,
  is_regex boolean not null default false,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  created_by uuid not null references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index banned_phrases_severity_idx on public.banned_phrases (severity);

-- User strikes (warnings, restrictions, bans)
create table public.user_strikes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  strike_type text not null check (strike_type in ('warning', 'restrict_24h', 'restrict_7d', 'ban')),
  issued_by uuid references public.profiles (id) on delete set null, -- null = system auto
  expires_at timestamptz, -- null = permanent
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index user_strikes_user_idx on public.user_strikes (user_id, is_active);
create index user_strikes_type_idx on public.user_strikes (strike_type);
create index user_strikes_expires_idx on public.user_strikes (expires_at) where is_active = true;

-- Moderation action log (audit trail)
create table public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  target_type text,
  target_id uuid,
  target_user_id uuid references public.profiles (id) on delete set null,
  moderator_id uuid references public.profiles (id) on delete set null, -- null = system action
  notes text,
  created_at timestamptz not null default now()
);

create index moderation_log_target_user_idx on public.moderation_log (target_user_id);
create index moderation_log_action_idx on public.moderation_log (action);
create index moderation_log_created_idx on public.moderation_log (created_at desc);

-- User blocks (users can block other users)
create table public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index user_blocks_blocker_idx on public.user_blocks (blocker_id);
create index user_blocks_blocked_idx on public.user_blocks (blocked_id);

-- Appeals (users can appeal strikes)
create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  strike_id uuid not null references public.user_strikes (id) on delete cascade,
  message text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index appeals_user_idx on public.appeals (user_id);
create index appeals_status_idx on public.appeals (status);
create index appeals_reviewed_idx on public.appeals (reviewed_at desc);

-- Alter reports table to add moderation fields
alter table public.reports add column if not exists target_user_id uuid references public.profiles (id) on delete set null;
alter table public.reports add column if not exists priority int not null default 0;
alter table public.reports add column if not exists status text not null default 'pending' check (status in ('pending', 'reviewed', 'actioned', 'dismissed'));
alter table public.reports drop constraint if exists reports_status_check;
alter table public.reports add column if not exists reviewed_by uuid references public.profiles (id) on delete set null;
alter table public.reports add column if not exists reviewed_at timestamptz;

drop index if exists reports_status_idx;
create index reports_status_idx on public.reports (status);
create index reports_priority_idx on public.reports (priority desc, created_at desc);

-- Alter profiles table to add restriction fields
alter table public.profiles add column if not exists is_restricted boolean not null default false;
alter table public.profiles add column if not exists restrict_until timestamptz;
alter table public.profiles add column if not exists ban_reason text;

create index profiles_restricted_idx on public.profiles (is_restricted) where is_restricted = true;
create index profiles_restrict_until_idx on public.profiles (restrict_until) where restrict_until is not null;

-- Function: Get user ID from reported content (for setting target_user_id)
create or replace function public.get_content_author(p_target_type text, p_target_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  case p_target_type
    when 'feed_post' then
      select author_user_id into v_user_id from public.feed_posts where id = p_target_id;
    when 'feed_comment' then
      select user_id into v_user_id from public.feed_comments where id = p_target_id;
    when 'event' then
      select host_user_id into v_user_id from public.events where id = p_target_id;
    when 'event_comment' then
      select user_id into v_user_id from public.event_comments where id = p_target_id;
    when 'lobby' then
      select host_user_id into v_user_id from public.live_lobbies where id = p_target_id;
    when 'lobby_comment' then
      select user_id into v_user_id from public.lobby_comments where id = p_target_id;
  end case;
  return v_user_id;
end;
$$;

grant execute on function public.get_content_author(text, uuid) to authenticated;

-- Function: Check if user is restricted or banned
create or replace function public.is_user_restricted(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select true from public.profiles
     where id = p_user and is_restricted = true and (restrict_until is null or restrict_until > now())),
    false
  );
$$;

-- Function: Get user moderation status (JSON response)
create or replace function public.check_user_status(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_ban_strike boolean;
begin
  select * into v_profile from public.profiles where id = p_user;
  if v_profile is null then
    return jsonb_build_object(
      'banned', false,
      'restricted', false,
      'restrict_until', null
    );
  end if;

  select exists(
    select 1 from public.user_strikes
    where user_id = p_user
      and strike_type = 'ban'
      and is_active = true
      and (expires_at is null or expires_at > now())
  ) into v_ban_strike;

  return jsonb_build_object(
    'banned', v_ban_strike or v_profile.is_restricted and v_profile.restrict_until is null,
    'restricted', v_profile.is_restricted,
    'restrict_until', v_profile.restrict_until
  );
end;
$$;

-- RLS Policies

alter table public.banned_phrases enable row level security;
alter table public.user_strikes enable row level security;
alter table public.moderation_log enable row level security;
alter table public.user_blocks enable row level security;
alter table public.appeals enable row level security;

-- Banned phrases: admins manage, authenticated can select
create policy "banned_phrases_select"
  on public.banned_phrases for select to authenticated using (true);

create policy "banned_phrases_manage_admin"
  on public.banned_phrases for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- User strikes: admins manage, users can see own
create policy "user_strikes_select_own"
  on public.user_strikes for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "user_strikes_manage_admin"
  on public.user_strikes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Moderation log: admins only
create policy "moderation_log_select_admin"
  on public.moderation_log for select to authenticated
  using (public.is_admin());

create policy "moderation_log_insert_admin"
  on public.moderation_log for insert to authenticated
  with check (public.is_admin());

-- User blocks: users manage own, can read own
create policy "user_blocks_select_own"
  on public.user_blocks for select to authenticated
  using (blocker_id = auth.uid());

create policy "user_blocks_insert_self"
  on public.user_blocks for insert to authenticated
  with check (blocker_id = auth.uid());

create policy "user_blocks_delete_self"
  on public.user_blocks for delete to authenticated
  using (blocker_id = auth.uid());

-- Appeals: users see own, admins see all
create policy "appeals_select_own_or_admin"
  on public.appeals for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "appeals_insert_own"
  on public.appeals for insert to authenticated
  with check (user_id = auth.uid());

create policy "appeals_update_admin"
  on public.appeals for update to authenticated
  using (public.is_admin());

-- Updated reports table RLS (modify existing policy if needed)
create policy "reports_select_admin_or_own"
  on public.reports for select to authenticated
  using (public.is_admin() or reporter_id = auth.uid());

-- Grant functions to authenticated users
grant execute on function public.is_user_restricted(uuid) to authenticated;
grant execute on function public.check_user_status(uuid) to authenticated;
