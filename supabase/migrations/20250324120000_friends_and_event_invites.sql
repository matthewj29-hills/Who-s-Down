-- Mutual friends + event invites (friends-only)

-- Friendships: undirected edge stored as sorted pair
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.profiles (id) on delete cascade,
  user_high uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint friendships_ordered check (user_low < user_high),
  unique (user_low, user_high)
);

create index friendships_user_low_idx on public.friendships (user_low);
create index friendships_user_high_idx on public.friendships (user_high);

-- Directed requests
create table public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles (id) on delete cascade,
  to_user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_user_id, to_user_id),
  check (from_user_id <> to_user_id)
);

create index friend_requests_to_idx on public.friend_requests (to_user_id) where status = 'pending';
create index friend_requests_from_idx on public.friend_requests (from_user_id) where status = 'pending';

create trigger friend_requests_updated_at before update on public.friend_requests
  for each row execute function public.set_updated_at();

-- Event invites (inviter must be friends with invitee — enforced in RLS)
create table public.event_invites (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, invitee_id),
  check (inviter_id <> invitee_id)
);

create index event_invites_invitee_idx on public.event_invites (invitee_id);
create index event_invites_event_idx on public.event_invites (event_id);

-- Atomic accept: creates friendship, clears both directions of pending requests
create or replace function public.accept_friend_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.friend_requests%rowtype;
  lo uuid;
  hi uuid;
begin
  select * into r
  from public.friend_requests
  where id = p_request_id and status = 'pending';

  if not found then
    raise exception 'Request not found or not pending';
  end if;

  if r.to_user_id <> auth.uid() then
    raise exception 'Not authorized';
  end if;

  if r.from_user_id < r.to_user_id then
    lo := r.from_user_id;
    hi := r.to_user_id;
  else
    lo := r.to_user_id;
    hi := r.from_user_id;
  end if;

  insert into public.friendships (user_low, user_high)
  values (lo, hi)
  on conflict (user_low, user_high) do nothing;

  delete from public.friend_requests
  where (from_user_id = r.from_user_id and to_user_id = r.to_user_id)
     or (from_user_id = r.to_user_id and to_user_id = r.from_user_id);
end;
$$;

grant execute on function public.accept_friend_request(uuid) to authenticated;

-- RLS
alter table public.friendships enable row level security;
alter table public.friend_requests enable row level security;
alter table public.event_invites enable row level security;

create policy "friendships_select_own"
  on public.friendships for select to authenticated
  using (auth.uid() = user_low or auth.uid() = user_high);

create policy "friendships_insert_as_member"
  on public.friendships for insert to authenticated
  with check (
    auth.uid() in (user_low, user_high)
    and user_low < user_high
  );

create policy "friendships_delete_own"
  on public.friendships for delete to authenticated
  using (auth.uid() = user_low or auth.uid() = user_high);

create policy "friend_requests_select_involved"
  on public.friend_requests for select to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

create policy "friend_requests_insert_self"
  on public.friend_requests for insert to authenticated
  with check (from_user_id = auth.uid() and from_user_id <> to_user_id);

create policy "friend_requests_update_recipient"
  on public.friend_requests for update to authenticated
  using (to_user_id = auth.uid());

create policy "friend_requests_delete_involved"
  on public.friend_requests for delete to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

create policy "event_invites_select"
  on public.event_invites for select to authenticated
  using (
    invitee_id = auth.uid()
    or inviter_id = auth.uid()
    or exists (
      select 1 from public.events e
      where e.id = event_id and e.host_user_id = auth.uid()
    )
  );

create policy "event_invites_insert_friends"
  on public.event_invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and exists (
      select 1 from public.friendships f
      where f.user_low = least(inviter_id, invitee_id)
        and f.user_high = greatest(inviter_id, invitee_id)
    )
  );

create policy "event_invites_delete_own"
  on public.event_invites for delete to authenticated
  using (inviter_id = auth.uid() or invitee_id = auth.uid());
