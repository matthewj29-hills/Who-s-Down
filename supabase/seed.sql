-- Demo seed data — run in Supabase SQL Editor AFTER:
-- 1) Applying migrations (see supabase/migrations)
-- 2) Signing up at least one user with email @wfu.edu (or your ALLOWED_EMAIL_DOMAIN)
-- 3) Replacing the email below if yours differs

DO $$
DECLARE
  uid uuid;
  demo_email text := 'hillmj@wfu.edu';
BEGIN
  SELECT id INTO uid FROM auth.users WHERE lower(email) = lower(demo_email) LIMIT 1;

  IF uid IS NULL THEN
    RAISE NOTICE 'No auth user found for %. Sign up first, then re-run this script.', demo_email;
    RETURN;
  END IF;

  -- Ensure profile exists (normally created by trigger)
  UPDATE public.profiles SET full_name = 'Demo Student', username = 'demo_student' WHERE id = uid;

  INSERT INTO public.events (
    title, description, category, host_user_id, host_display_name,
    location_name, event_date, start_time, end_time, timezone,
    max_capacity, allow_waitlist, cost_label, tags, visibility, comments_enabled, status
  ) VALUES
  (
    'Wake Basketball 3v3 Tournament',
    'Bring your squad — winners get bragging rights and snack bar vouchers.',
    'Sports', uid, 'Demo Student',
    'Main Gym Court A', (CURRENT_DATE + 3)::date, '17:00:00', '20:00:00', 'America/New_York',
    24, true, 'Free', ARRAY['basketball','3v3'], 'school-only', true, 'upcoming'
  ),
  (
    'Chess Club Weekly Meetup',
    'All skill levels welcome. Boards provided.',
    'Games', uid, 'Chess Club',
    'Student Center Room 204', (CURRENT_DATE + 1)::date, '19:00:00', '21:00:00', 'America/New_York',
    40, true, 'Free', ARRAY['chess','strategy'], 'school-only', true, 'upcoming'
  ),
  (
    'Econ Midterm Study Session',
    'Ch 4–7 review, practice problems, shared notes.',
    'Study', uid, 'Demo Student',
    'Library Group Study B', (CURRENT_DATE + 2)::date, '15:00:00', '17:30:00', 'America/New_York',
    20, true, 'Free', ARRAY['econ','midterm'], 'school-only', true, 'upcoming'
  ),
  (
    'Friday House Party',
    'Theme: neon. Campus-approved off-campus address shared to RSVPs only.',
    'Parties', uid, 'Demo Student',
    'Off-campus (RSVP for address)', (CURRENT_DATE + 5)::date, '22:00:00', '02:00:00', 'America/New_York',
    80, true, '$5 for drinks', ARRAY['social','theme'], 'school-only', true, 'upcoming'
  ),
  (
    'Startup Club Guest Speaker',
    'Founder talk + Q&A on building in college.',
    'Career', uid, 'Startup Club',
    'Innovation Hall 101', (CURRENT_DATE + 7)::date, '18:30:00', '20:00:00', 'America/New_York',
    120, true, 'Free', ARRAY['startup','speaker'], 'school-only', true, 'upcoming'
  ),
  (
    'Volunteer Cleanup — Quad & Gardens',
    'Gloves and bags provided. Community service hours signed.',
    'Volunteer', uid, 'Sustainability Org',
    'Main Quad', (CURRENT_DATE + 4)::date, '10:00:00', '13:00:00', 'America/New_York',
    50, true, 'Free', ARRAY['volunteer','outdoors'], 'school-only', true, 'upcoming'
  );

  INSERT INTO public.live_lobbies (
    title, category, description, host_user_id, host_display_name,
    location_name, starts_at, end_at, max_people, skill_level,
    contact_visibility, is_active, status, tags
  ) VALUES
  (
    'Need 2 for Catan in student center',
    'Games', 'Have base game + 5-6 player expansion. Chill vibes.',
    uid, 'Demo Student',
    'Student Center lounge', NOW() + INTERVAL '25 minutes', NOW() + INTERVAL '3 hours',
    6, 'beginner', 'username_only', true, 'forming', ARRAY['board games','catan']
  ),
  (
    'Basketball at gym in 15 mins',
    'Sports', 'Run full court if we get 10.',
    uid, 'Demo Student',
    'Rec Center courts', NOW() + INTERVAL '15 minutes', NOW() + INTERVAL '2 hours',
    10, 'intermediate', 'username_only', true, 'forming', ARRAY['basketball','pickup']
  ),
  (
    'Anyone studying in library at 8?',
    'Study', 'Quiet floor 3 — exam week grind.',
    uid, 'Demo Student',
    'Library Floor 3', NOW() + INTERVAL '2 hours', NOW() + INTERVAL '5 hours',
    8, NULL, 'none', true, 'forming', ARRAY['study','quiet']
  ),
  (
    'Tennis partner this afternoon',
    'Sports', 'Intermediate rallying, have rackets.',
    uid, 'Demo Student',
    'Outdoor courts', NOW() + INTERVAL '4 hours', NOW() + INTERVAL '6 hours',
    2, 'intermediate', 'email_visible', true, 'forming', ARRAY['tennis']
  ),
  (
    'Poker game in lounge tonight',
    'Games', 'Low stakes, friendly. 21+ where required.',
    uid, 'Demo Student',
    'North Hall lounge', NOW() + INTERVAL '6 hours', NOW() + INTERVAL '10 hours',
    8, NULL, 'username_only', true, 'forming', ARRAY['poker','cards']
  ),
  (
    'Food run in 20 min',
    'Food', 'Taco truck — splitting rides.',
    uid, 'Demo Student',
    'Dorm circle pickup', NOW() + INTERVAL '20 minutes', NOW() + INTERVAL '1 hour',
    4, NULL, 'none', true, 'forming', ARRAY['food','tacos']
  );

  INSERT INTO public.feed_posts (
    author_user_id, author_display_name, title, body_text, media_urls,
    post_type, category, tags, upvote_count, downvote_count, score, comment_count
  ) VALUES
  (
    uid, 'Demo Student', NULL,
    'Campus squirrel just stole my entire muffin. I respect the hustle.',
    '{}', 'text', 'Humor', ARRAY['meme','squirrel'], 42, 2, 40, 0
  ),
  (
    uid, 'Demo Student', 'Lost AirPods Pro case',
    'Black case, no pods inside. Probably near the union. Initials on case: D.S.',
    '{}', 'text', 'Lost & Found', ARRAY['lost'], 18, 0, 18, 0
  ),
  (
    uid, 'Demo Student', 'Chess club this Thursday',
    'We''re doing blitz night — come through even if you''re new.',
    '{}', 'text', 'Announcements', ARRAY['chess','club'], 31, 1, 30, 0
  ),
  (
    uid, 'Demo Student', 'Hot take: dining hall fries > everything',
    'Discuss. Politely.',
    '{}', 'text', 'Discussion', ARRAY['food','debate'], 55, 12, 43, 0
  ),
  (
    uid, 'Demo Student', NULL,
    'Who''s going to the acapella show Friday? Lineup looks insane.',
    '{}', 'text', 'General', ARRAY['music','events'], 22, 0, 22, 0
  ),
  (
    uid, 'Demo Student', 'Free notebooks outside chem lab',
    'Org over-ordered — take one if you need.',
    '{}', 'text', 'Announcements', ARRAY['free'], 14, 0, 14, 0
  );

  INSERT INTO public.lobby_participants (lobby_id, user_id)
  SELECT l.id, uid
  FROM public.live_lobbies l
  WHERE l.host_user_id = uid
    AND NOT EXISTS (
      SELECT 1 FROM public.lobby_participants p WHERE p.lobby_id = l.id AND p.user_id = uid
    );

  PERFORM public.refresh_event_rsvp_count(e.id) FROM public.events e WHERE e.host_user_id = uid;

  RAISE NOTICE 'Seed complete for user %', demo_email;
END $$;
