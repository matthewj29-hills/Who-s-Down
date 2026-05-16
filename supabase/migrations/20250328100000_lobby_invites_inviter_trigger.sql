-- Ensure lobby invite inviter always matches the session (fixes RLS when client sends wrong myId).
-- Friendship check via SECURITY DEFINER avoids any edge cases with friendships RLS in policy subqueries.

create or replace function public.users_are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.friendships f
    where f.user_low = least(a, b)
      and f.user_high = greatest(a, b)
  );
$$;

create or replace function public.trg_lobby_invites_set_inviter()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Must be authenticated to create a lobby invite';
  end if;
  new.inviter_id := auth.uid();
  return new;
end;
$$;

drop trigger if exists lobby_invites_set_inviter on public.lobby_invites;
create trigger lobby_invites_set_inviter
  before insert on public.lobby_invites
  for each row
  execute function public.trg_lobby_invites_set_inviter();

drop policy if exists "lobby_invites_insert_friends" on public.lobby_invites;
create policy "lobby_invites_insert_friends"
  on public.lobby_invites for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and public.users_are_friends(auth.uid(), invitee_id)
    and public.lobby_inviter_may_invite(lobby_id, auth.uid())
  );
