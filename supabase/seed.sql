-- Owner: Megan. SAMPLE PEOPLE FOR A TEST DATABASE ONLY. Never run this on the
-- live site. Every sample person is named "Test ..." and uses an
-- @example.test address, and none of them can sign in.
--
-- To run it on a test project, first delete the "raise exception" line below.
do $$ begin
  raise exception 'seed.sql is for a test database only. See the note at the top.';
end $$;

insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid,
       'test' || n || '@example.test',
       jsonb_build_object('first_name', name, 'chapter', chapter, 'under_13', 'no')
from (values
  (1, 'Test Maya', 'Berkeley'), (2, 'Test Jordan', 'Berkeley'), (3, 'Test Ana', 'Temple City'),
  (4, 'Test Chris', 'New York'), (5, 'Test Lily', 'Temple City'), (6, 'Test Sam', 'New York')
) as people (n, name, chapter);

insert into public.kits (volunteer_id, project_id, delivery, status, requested_at, received_at, due_date)
select ('00000000-0000-4000-8000-00000000000' || k.n)::uuid, p.id, 'chapter_box', k.status,
       now() - make_interval(days => k.days + 2), now() - make_interval(days => k.days), current_date - k.days + 21
from (values
  (1, 'pocket-pup', 'in_progress', 2), (2, 'squishy-octopus', 'in_progress', 31), (3, 'sad-kitty', 'finished', 18),
  (4, 'squishy-octopus', 'received', 44), (5, 'mini-teddy-bear', 'in_progress', 12), (6, 'pocket-pup', 'in_progress', 29)
) as k (n, slug, status, days)
join public.projects p on p.slug = k.slug;

insert into public.points_ledger (volunteer_id, amount, reason)
values ('00000000-0000-4000-8000-000000000001', 340, 'Sample points'),
       ('00000000-0000-4000-8000-000000000003', 900, 'Sample points');

insert into public.notifications (type, title, body, action_label, action_url) values
  ('fundraiser', 'Holiday drive is live', 'Help us fill more kits before winter break.', 'Donate or share', '/donate'),
  ('event', 'Winter Friends challenge started', 'Make any snowy animal by Dec 31 for 75 pts.', 'See challenge', '/portal/learn');

insert into public.community_posts (author_id, kind, title, tag, status) values
  ('00000000-0000-4000-8000-000000000001', 'photo', 'Inky the Octopus', 'Donated', 'approved'),
  ('00000000-0000-4000-8000-000000000003', 'photo', 'Mochi the Kitty', 'Winter Friends', 'pending');
