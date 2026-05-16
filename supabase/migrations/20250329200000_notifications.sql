-- Notifications system for Who's Down
-- Supports email (Resend) and web push notifications with per-event-type toggles

-- Notification preferences table
create table public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,

  -- Global channel toggles
  email_enabled boolean not null default true,
  push_enabled boolean not null default false,

  -- Friend request events
  friend_request_received_email boolean not null default true,
  friend_request_received_push boolean not null default false,

  -- Friend acceptance event
  friend_request_accepted_email boolean not null default true,
  friend_request_accepted_push boolean not null default false,

  -- Event invitation
  event_invite_received_email boolean not null default true,
  event_invite_received_push boolean not null default false,

  -- Lobby invitation
  lobby_invite_received_email boolean not null default true,
  lobby_invite_received_push boolean not null default false,

  -- Event starting soon
  event_starting_soon_email boolean not null default true,
  event_starting_soon_push boolean not null default false,

  -- Lobby starting soon
  lobby_starting_soon_email boolean not null default true,
  lobby_starting_soon_push boolean not null default false,

  -- Comments on posts
  comment_on_your_post_email boolean not null default true,
  comment_on_your_post_push boolean not null default false,

  -- Comments on events
  comment_on_your_event_email boolean not null default true,
  comment_on_your_event_push boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notification_preferences_user_idx on public.notification_preferences (user_id);

-- Push subscriptions table
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- Notification audit log
create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  channel text not null check (channel in ('email', 'push')),
  status text not null check (status in ('sent', 'failed', 'skipped')),
  error text,
  created_at timestamptz not null default now()
);

create index notification_log_user_idx on public.notification_log (user_id);
create index notification_log_created_idx on public.notification_log (created_at desc);
create index notification_log_event_type_idx on public.notification_log (event_type);

-- RLS
alter table public.notification_preferences enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_log enable row level security;

-- Notification preferences policies
create policy "notification_preferences_select_own"
  on public.notification_preferences for select to authenticated
  using (user_id = auth.uid());

create policy "notification_preferences_insert_own"
  on public.notification_preferences for insert to authenticated
  with check (user_id = auth.uid());

create policy "notification_preferences_update_own"
  on public.notification_preferences for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Push subscriptions policies
create policy "push_subscriptions_select_own"
  on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());

create policy "push_subscriptions_insert_own"
  on public.push_subscriptions for insert to authenticated
  with check (user_id = auth.uid());

create policy "push_subscriptions_delete_own"
  on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid());

-- Notification log policies
create policy "notification_log_select_own"
  on public.notification_log for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Helper function to upsert default notification preferences
create or replace function public.upsert_notification_preferences(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.notification_preferences (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;
end;
$$;

-- Updated at trigger for notification preferences
create trigger notification_preferences_updated_at before update on public.notification_preferences
  for each row execute function public.set_updated_at();
