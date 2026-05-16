-- Fix "Not allowed" on RSVP: recompute_reputation(host_id) runs from events trigger while
-- auth.uid() is the guest who RSVPed. Remove the auth.uid() = p_user check (see 271300).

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
