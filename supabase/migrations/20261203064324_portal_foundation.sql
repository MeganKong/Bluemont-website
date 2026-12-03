-- Owner: Megan. Volunteer portal foundation: chapters, profiles, projects,
-- kits, points, badges, rewards, notifications, messages, community and more.
--
-- NOT YET APPLIED to the live database. Try it on a test project first.
--
-- Privacy rules (row level security):
-- - Volunteers see only their own profile, kits, progress and messages.
-- - Chapter leads see volunteers, kits and messages in their chapter.
-- - Officers see and manage everything.
-- - Volunteers can't give themselves points, change their kit status, role,
--   chapter or age answer. Writes for those arrive with each build phase, as
--   database functions that check the rules.
-- Shelter requests will extend public.plushie_requests in build phase 7.

-- ── Roles: add chapter leads ─────────────────────────────────────────────
alter table public.user_roles drop constraint user_roles_role_check;
alter table public.user_roles add constraint user_roles_role_check
  check (role in ('volunteer', 'chapter_lead', 'officer'));

-- ── Chapters and profiles ────────────────────────────────────────────────
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  city text not null check (char_length(city) between 1 and 80)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default 'Volunteer' check (char_length(first_name) between 1 and 50),
  chapter_id uuid references public.chapters (id) on delete set null,
  skill_level text check (skill_level in ('beginner', 'intermediate', 'advanced')),
  delivery_pref text check (delivery_pref in ('chapter_box', 'officer', 'mail')),
  weekly_hours integer check (weekly_hours between 0 and 40),
  streak_weeks integer not null default 0 check (streak_weeks >= 0),
  streak_freezes_left integer not null default 1 check (streak_freezes_left >= 0),
  last_active_week date,
  notify_email boolean not null default false,
  avatar_url text check (char_length(avatar_url) <= 300),
  created_at timestamptz not null default now(),
  is_under_13 boolean, -- empty until they answer
  parent_consent_at timestamptz,
  deactivated_at timestamptz
);
create index profiles_chapter_id_idx on public.profiles (chapter_id);

-- Parent emails are kept apart so chapter leads can't read them.
create table public.parental_consent_requests (
  volunteer_id uuid primary key references public.profiles (id) on delete cascade,
  parent_email text not null check (char_length(parent_email) between 3 and 200 and parent_email like '%_@_%'),
  requested_at timestamptz not null default now()
);

-- ── Projects ─────────────────────────────────────────────────────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  plushie_name text not null,
  personality_line text not null,
  track text not null check (track in ('warmup', 'first_friends', 'master_makers', 'challenge')),
  sort_order integer not null,
  teaches text[] not null default '{}',
  est_hours numeric(4, 1),
  materials jsonb not null default '[]',
  youtube_id text,
  youtube_id_left text, -- left-handed video, where one exists
  designer_name text,
  credit_url text,
  source_number integer,
  is_published boolean not null default false
);

create table public.project_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  sort_order integer not null,
  title text not null,
  video_start_seconds integer check (video_start_seconds >= 0),
  youtube_id text, -- only for projects split over two videos
  tip text,
  unique (project_id, sort_order)
);

-- ── Kits and progress ────────────────────────────────────────────────────
create table public.kits (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid not null references public.projects (id),
  delivery text not null check (delivery in ('chapter_box', 'officer', 'mail')),
  status text not null default 'requested' check (status in
    ('requested', 'packed', 'received', 'in_progress', 'finished', 'dropped_off', 'donated')),
  requested_at timestamptz not null default now(),
  packed_at timestamptz,
  received_at timestamptz,
  due_date date,
  extended boolean not null default false,
  finished_photo_url text,
  donated_at timestamptz,
  shelter_request_id uuid references public.plushie_requests (id) on delete set null
);
create index kits_volunteer_id_idx on public.kits (volunteer_id);
create index kits_project_id_idx on public.kits (project_id);
create index kits_shelter_request_id_idx on public.kits (shelter_request_id);

create table public.step_progress (
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  kit_id uuid not null references public.kits (id) on delete cascade,
  step_id uuid not null references public.project_steps (id) on delete cascade,
  completed_at timestamptz not null default now(),
  photo_url text,
  primary key (kit_id, step_id)
);
create index step_progress_volunteer_id_idx on public.step_progress (volunteer_id);
create index step_progress_step_id_idx on public.step_progress (step_id);

-- A volunteer's points are the sum of these rows. Rows are never edited.
create table public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null,
  ref_id uuid,
  created_at timestamptz not null default now(),
  unique (volunteer_id, reason, ref_id) -- never award the same thing twice
);

-- ── Badges and rewards ───────────────────────────────────────────────────
create table public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null
);
create table public.user_badges (
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  badge_id uuid not null references public.badges (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (volunteer_id, badge_id)
);
create index user_badges_badge_id_idx on public.user_badges (badge_id);
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  cost integer not null check (cost > 0),
  active boolean not null default true
);
create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  reward_id uuid not null references public.rewards (id),
  status text not null default 'requested' check (status in ('requested', 'sent')),
  created_at timestamptz not null default now()
);
create index redemptions_volunteer_id_idx on public.redemptions (volunteer_id);
create index redemptions_reward_id_idx on public.redemptions (reward_id);

-- ── Notifications and help ───────────────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade, -- empty = broadcast
  chapter_id uuid references public.chapters (id) on delete cascade, -- empty = all chapters
  type text not null check (type in ('message', 'drop_off', 'kit', 'fundraiser', 'event', 'reward', 'community')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 1000),
  action_label text,
  action_url text check (action_url like '/%' and action_url not like '//%'),
  created_at timestamptz not null default now()
);
create index notifications_user_id_idx on public.notifications (user_id);
create index notifications_chapter_id_idx on public.notifications (chapter_id);
create table public.notification_reads (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  notification_id uuid not null references public.notifications (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, notification_id)
);
create index notification_reads_notification_id_idx on public.notification_reads (notification_id);
create table public.message_threads (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  topic text not null check (topic in ('stuck', 'kit', 'drop_off', 'other')),
  assigned_role text,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index message_threads_volunteer_id_idx on public.message_threads (volunteer_id);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.message_threads (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  photo_url text,
  created_at timestamptz not null default now()
);
create index messages_thread_id_idx on public.messages (thread_id);
create index messages_sender_id_idx on public.messages (sender_id);
create table public.help_call_requests (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  note text check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create index help_call_requests_volunteer_id_idx on public.help_call_requests (volunteer_id);

-- ── Community ────────────────────────────────────────────────────────────
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('photo', 'resource', 'question')),
  title text not null check (char_length(title) between 1 and 120),
  body text check (char_length(body) <= 2000),
  url text check (url like 'https://%'),
  photo_url text,
  tag text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);
create index community_posts_author_id_idx on public.community_posts (author_id);
create table public.post_cheers (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (post_id, user_id)
);
create table public.post_saves (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (post_id, user_id)
);
create table public.post_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);
create index post_cheers_user_id_idx on public.post_cheers (user_id);
create index post_saves_user_id_idx on public.post_saves (user_id);
create index post_replies_post_id_idx on public.post_replies (post_id);
create index post_replies_author_id_idx on public.post_replies (author_id);

-- ── Drop-offs, fundraisers, donations, settings ──────────────────────────
create table public.drop_off_events (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  location text not null,
  notes text
);
create index drop_off_events_chapter_id_idx on public.drop_off_events (chapter_id);
create table public.fundraisers (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  goal_cents integer check (goal_cents > 0), -- empty until decided
  raised_cents integer not null default 0 check (raised_cents >= 0),
  active boolean not null default false
);
create table public.donations (
  id uuid primary key default gen_random_uuid(),
  amount_cents integer not null check (amount_cents > 0),
  frequency text not null check (frequency in ('once', 'monthly')),
  donor_name text,
  donor_email text,
  provider text,
  provider_ref text,
  status text not null default 'test',
  created_at timestamptz not null default now()
);
create table public.settings (
  key text primary key,
  value jsonb not null
);

-- ── Who's asking? ────────────────────────────────────────────────────────
create function public.my_chapter_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select chapter_id from public.profiles where id = (select auth.uid());
$$;

-- Am I the chapter lead of this chapter?
create function public.leads_chapter(chapter uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles r join public.profiles p on p.id = r.user_id
    where r.user_id = (select auth.uid()) and r.role = 'chapter_lead' and p.chapter_id = chapter
  );
$$;

-- Is this volunteer mine, an officer's to see, or in the chapter I lead?
create function public.can_see_volunteer(volunteer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select volunteer = (select auth.uid())
    or public.is_officer()
    or public.leads_chapter((select chapter_id from public.profiles where id = volunteer));
$$;

-- ── Row level security and grants ────────────────────────────────────────
alter table public.chapters enable row level security;
revoke all on public.chapters from anon, authenticated;
grant all on public.chapters to service_role;
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant all on public.profiles to service_role;
alter table public.parental_consent_requests enable row level security;
revoke all on public.parental_consent_requests from anon, authenticated;
grant all on public.parental_consent_requests to service_role;
alter table public.projects enable row level security;
revoke all on public.projects from anon, authenticated;
grant all on public.projects to service_role;
alter table public.project_steps enable row level security;
revoke all on public.project_steps from anon, authenticated;
grant all on public.project_steps to service_role;
alter table public.kits enable row level security;
revoke all on public.kits from anon, authenticated;
grant all on public.kits to service_role;
alter table public.step_progress enable row level security;
revoke all on public.step_progress from anon, authenticated;
grant all on public.step_progress to service_role;
alter table public.points_ledger enable row level security;
revoke all on public.points_ledger from anon, authenticated;
grant all on public.points_ledger to service_role;
alter table public.badges enable row level security;
revoke all on public.badges from anon, authenticated;
grant all on public.badges to service_role;
alter table public.user_badges enable row level security;
revoke all on public.user_badges from anon, authenticated;
grant all on public.user_badges to service_role;
alter table public.rewards enable row level security;
revoke all on public.rewards from anon, authenticated;
grant all on public.rewards to service_role;
alter table public.redemptions enable row level security;
revoke all on public.redemptions from anon, authenticated;
grant all on public.redemptions to service_role;
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant all on public.notifications to service_role;
alter table public.notification_reads enable row level security;
revoke all on public.notification_reads from anon, authenticated;
grant all on public.notification_reads to service_role;
alter table public.message_threads enable row level security;
revoke all on public.message_threads from anon, authenticated;
grant all on public.message_threads to service_role;
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant all on public.messages to service_role;
alter table public.help_call_requests enable row level security;
revoke all on public.help_call_requests from anon, authenticated;
grant all on public.help_call_requests to service_role;
alter table public.community_posts enable row level security;
revoke all on public.community_posts from anon, authenticated;
grant all on public.community_posts to service_role;
alter table public.post_cheers enable row level security;
revoke all on public.post_cheers from anon, authenticated;
grant all on public.post_cheers to service_role;
alter table public.post_saves enable row level security;
revoke all on public.post_saves from anon, authenticated;
grant all on public.post_saves to service_role;
alter table public.post_replies enable row level security;
revoke all on public.post_replies from anon, authenticated;
grant all on public.post_replies to service_role;
alter table public.drop_off_events enable row level security;
revoke all on public.drop_off_events from anon, authenticated;
grant all on public.drop_off_events to service_role;
alter table public.fundraisers enable row level security;
revoke all on public.fundraisers from anon, authenticated;
grant all on public.fundraisers to service_role;
alter table public.donations enable row level security;
revoke all on public.donations from anon, authenticated;
grant all on public.donations to service_role;
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
grant all on public.settings to service_role;

-- Shared content: officers manage it, signed-in people read it.
grant select, insert, update, delete on public.chapters to authenticated;
create policy "Read chapters" on public.chapters for select to authenticated
  using (true);
create policy "Officers manage chapters" on public.chapters for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.projects to authenticated;
create policy "Read projects" on public.projects for select to authenticated
  using (is_published or (select public.is_officer()));
create policy "Officers manage projects" on public.projects for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.project_steps to authenticated;
create policy "Read project_steps" on public.project_steps for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id) or (select public.is_officer()));
create policy "Officers manage project_steps" on public.project_steps for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.badges to authenticated;
create policy "Read badges" on public.badges for select to authenticated
  using (true);
create policy "Officers manage badges" on public.badges for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.rewards to authenticated;
create policy "Read rewards" on public.rewards for select to authenticated
  using (active or (select public.is_officer()));
create policy "Officers manage rewards" on public.rewards for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.drop_off_events to authenticated;
create policy "Read drop_off_events" on public.drop_off_events for select to authenticated
  using (true);
create policy "Officers manage drop_off_events" on public.drop_off_events for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.fundraisers to authenticated;
create policy "Read fundraisers" on public.fundraisers for select to authenticated
  using (active or (select public.is_officer()));
create policy "Officers manage fundraisers" on public.fundraisers for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.settings to authenticated;
create policy "Read settings" on public.settings for select to authenticated
  using (true);
create policy "Officers manage settings" on public.settings for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));

-- Profiles: people can change only these columns. Role, chapter, age answer
-- and consent are protected.
grant select on public.profiles to authenticated;
grant update (first_name, delivery_pref, weekly_hours, notify_email, avatar_url) on public.profiles to authenticated;
create policy "See own, chapter or all profiles" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_officer()) or (select public.leads_chapter(public.my_chapter_id())) and chapter_id = (select public.my_chapter_id()));
create policy "Change own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
grant select on public.parental_consent_requests to authenticated;
create policy "Own or officers" on public.parental_consent_requests for select to authenticated
  using (volunteer_id = (select auth.uid()) or (select public.is_officer()));

-- Volunteer records: read your own; officers write.
grant select, insert, update, delete on public.kits to authenticated;
create policy "See kits" on public.kits for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers manage kits" on public.kits for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.step_progress to authenticated;
create policy "See step_progress" on public.step_progress for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers manage step_progress" on public.step_progress for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert on public.points_ledger to authenticated;
create policy "See points_ledger" on public.points_ledger for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers add points" on public.points_ledger for insert to authenticated
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.user_badges to authenticated;
create policy "See user_badges" on public.user_badges for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers manage user_badges" on public.user_badges for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.redemptions to authenticated;
create policy "See redemptions" on public.redemptions for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers manage redemptions" on public.redemptions for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.message_threads to authenticated;
create policy "See message_threads" on public.message_threads for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers manage message_threads" on public.message_threads for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, update, delete on public.help_call_requests to authenticated;
create policy "See help_call_requests" on public.help_call_requests for select to authenticated
  using (public.can_see_volunteer(volunteer_id));
create policy "Officers manage help_call_requests" on public.help_call_requests for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));

grant select, insert, update, delete on public.messages, public.notifications, public.community_posts, public.post_replies to authenticated;
create policy "See messages in visible threads" on public.messages for select to authenticated
  using (exists (select 1 from public.message_threads t where t.id = thread_id));
create policy "Officers manage messages" on public.messages for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
create policy "See notifications meant for me" on public.notifications for select to authenticated
  using ((select public.is_officer()) or user_id = (select auth.uid()) or (user_id is null and (chapter_id is null or chapter_id = (select public.my_chapter_id()))));
create policy "Officers manage notifications" on public.notifications for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select, insert, delete on public.notification_reads to authenticated;
create policy "See own reads" on public.notification_reads for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Mark visible notifications read" on public.notification_reads for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.notifications n where n.id = notification_id));
create policy "Mark unread again" on public.notification_reads for delete to authenticated
  using (user_id = (select auth.uid()));
create policy "See approved or own community_posts" on public.community_posts for select to authenticated
  using (status = 'approved' or author_id = (select auth.uid()) or (select public.is_officer()));
create policy "Officers moderate community_posts" on public.community_posts for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
create policy "See approved or own post_replies" on public.post_replies for select to authenticated
  using (status = 'approved' or author_id = (select auth.uid()) or (select public.is_officer()));
create policy "Officers moderate post_replies" on public.post_replies for all to authenticated
  using ((select public.is_officer()))
  with check ((select public.is_officer()));
grant select on public.post_cheers to authenticated;
create policy "See own post_cheers" on public.post_cheers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_officer()));
grant select on public.post_saves to authenticated;
create policy "See own post_saves" on public.post_saves for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_officer()));
grant select on public.donations to authenticated;
create policy "Officers read donations" on public.donations for select to authenticated
  using ((select public.is_officer()));

-- ── New accounts get a profile ───────────────────────────────────────────
create function public.give_new_user_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  info jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  under text := info ->> 'under_13';
  parent text := trim(coalesce(info ->> 'parent_email', ''));
begin
  insert into public.profiles (id, first_name, chapter_id, is_under_13)
  values (
    new.id,
    coalesce(left(nullif(trim(info ->> 'first_name'), ''), 50), 'Volunteer'),
    (select id from public.chapters where name = info ->> 'chapter'),
    case under when 'yes' then true when 'no' then false end
  );
  if under = 'yes' and char_length(parent) between 3 and 200 and parent like '%_@_%' then
    insert into public.parental_consent_requests (volunteer_id, parent_email) values (new.id, parent);
  end if;
  return new;
end;
$$;
revoke execute on function public.give_new_user_profile() from public, anon, authenticated;
create trigger on_auth_user_created_give_profile
  after insert on auth.users for each row execute function public.give_new_user_profile();

-- Accounts made before this get a profile too (the portal asks their age).
insert into public.profiles (id, first_name)
select id, coalesce(left(nullif(trim(raw_user_meta_data ->> 'first_name'), ''), 50), 'Volunteer')
from auth.users;

-- Answer the age question, once.
create function public.set_my_age(under_13 boolean, parent_email text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if under_13 is null then raise exception 'Please answer the question'; end if;
  update public.profiles set is_under_13 = under_13
  where id = auth.uid() and is_under_13 is null;
  if not found then raise exception 'Already answered'; end if;
  if under_13 then
    insert into public.parental_consent_requests (volunteer_id, parent_email)
    values (auth.uid(), trim(set_my_age.parent_email));
  end if;
end;
$$;

-- Officers record that a parent said yes.
create function public.record_parent_consent(volunteer uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_officer() then raise exception 'Officers only'; end if;
  update public.profiles set parent_consent_at = now() where id = volunteer and is_under_13;
end;
$$;

revoke execute on function public.my_chapter_id(), public.leads_chapter(uuid), public.can_see_volunteer(uuid),
  public.set_my_age(boolean, text), public.record_parent_consent(uuid) from public, anon;
grant execute on function public.my_chapter_id(), public.leads_chapter(uuid), public.can_see_volunteer(uuid),
  public.set_my_age(boolean, text), public.record_parent_consent(uuid) to authenticated;

-- ── Starting content (real settings, not sample people) ──────────────────
insert into public.chapters (name, city) values
  ('Berkeley', 'Berkeley'), ('Temple City', 'Temple City'), ('New York', 'New York'); -- [PLACEHOLDER: confirm]

insert into public.projects (slug, title, plushie_name, personality_line, track, sort_order, youtube_id, youtube_id_left, designer_name, credit_url, source_number, is_published) values
  ('bouncy-chick', 'Bouncy Chick', 'Pip', 'Pip hops at everything.', 'warmup', 0, 'MgnsY12ytX8', null, 'Avocado Handmade', 'https://www.youtube.com/watch?v=MgnsY12ytX8', 7, true), -- officer to approve
  ('squishy-octopus', 'Squishy Octopus', 'Inky', 'Inky gives eight hugs at once.', 'first_friends', 1, 'CQllto9Q60s', null, 'Sweet Softies', 'https://www.sweetsofties.com/2022/07/octopus-squish.html', 1, true),
  ('pocket-pup', 'Pocket Pup', 'Biscuit', 'Biscuit loves belly rubs and muddy puddles.', 'first_friends', 2, 'WsDsB_ANuVY', 'UIl30wN-AsU', 'Yarn Society', 'https://www.youtube.com/watch?v=WsDsB_ANuVY', 2, true),
  ('mini-teddy-bear', 'Mini Teddy Bear', 'Maple', 'Maple is the best at naps.', 'first_friends', 3, 'YduN0969W3s', null, 'Amigurumis Atina', 'https://www.youtube.com/watch?v=YduN0969W3s', 3, true),
  ('flipper-the-whale', 'Flipper the Whale', 'Flipper', 'Flipper waves hello to everyone.', 'first_friends', 4, 'uHppJQBMFf8', null, 'Sweet Softies', 'https://www.sweetsofties.com/2023/03/flipper-friends.html', 4, true),
  ('sad-kitty', 'Sad Kitty', 'Mochi', 'Mochi cheers up when you hold them.', 'master_makers', 1, 'DEX8ZQAJD-I', '0McWy2K4A6g', 'Yarn Society', 'https://www.ravelry.com/patterns/library/sad-kitty', 5, true),
  ('lenny-the-octopus', 'Lenny the Octopus', 'Lenny', 'Lenny never loses a high five.', 'master_makers', 2, '6CAkKEGPHpk', null, 'megurumi creative', 'https://www.ravelry.com/patterns/library/lenny-the-octopus', 6, true);

insert into public.project_steps (project_id, sort_order, title, video_start_seconds, tip, youtube_id)
select p.id, s.n, s.title, s.secs, s.tip, s.video
from (values
  ('bouncy-chick', 1, 'Magic ring and first round', 26, 'Velvet yarn can snap, so pull the ring closed gently.', null),
  ('bouncy-chick', 2, 'Make it bigger (rounds 2 and 3)', 99, 'Count stitches out loud.', null),
  ('bouncy-chick', 3, 'Rounds 4 to 6, with little wings', 256, 'Count stitches out loud.', null),
  ('bouncy-chick', 4, 'Round out the body (rounds 7 to 9)', 480, 'Use a stitch marker at the start of each round.', null),
  ('bouncy-chick', 5, 'Start closing (rounds 10 and 11)', 722, 'Add the eyes and stuffing before the hole gets small.', null),
  ('bouncy-chick', 6, 'Close it up', 853, 'The video puts the eyes between rounds 5 and 6, with the beak stitched there too.', null),
  ('squishy-octopus', 1, 'Materials', 10, 'Lay everything out before you start.', null),
  ('squishy-octopus', 2, 'Crochet the octopus', 36, 'Pause the video as often as you like.', null),
  ('squishy-octopus', 3, 'Finished look', 972, 'Pull the tentacles down, or curl them up so Inky can sit.', null),
  ('pocket-pup', 1, 'Gather your supplies', 28, 'Any chunky chenille color works. Lay everything out first.', null),
  ('pocket-pup', 2, 'Start the head', 34, 'Chain 2 instead of a magic ring; velvet yarn hides the hole.', null),
  ('pocket-pup', 3, 'Ears', 283, 'Count stitches out loud. Pull gently so the fluff stays on.', null),
  ('pocket-pup', 4, 'Bobble round', 770, 'Use a stitch marker at the start of each round.', null),
  ('pocket-pup', 5, 'Eyes and nose', 1085, 'Push safety eyes in before you close the head.', null),
  ('pocket-pup', 6, 'Body and finish', 1173, 'Stuff firmly so Biscuit stays huggable.', null),
  ('mini-teddy-bear', 1, 'Materials', 10, 'Lay everything out before you start.', null),
  ('mini-teddy-bear', 2, 'Body', 34, 'Use a stitch marker at the start of each round.', null),
  ('mini-teddy-bear', 3, 'Face details', 1407, 'Pin the face before you sew it.', null),
  ('mini-teddy-bear', 4, 'Finished bear', 1503, 'Weave in the ends and give it a squeeze.', null),
  ('flipper-the-whale', 1, 'Materials', 75, 'The video makes three sea friends. Follow it for the whale.', null),
  ('flipper-the-whale', 2, 'Body', 104, 'Count stitches out loud.', null),
  ('flipper-the-whale', 3, 'Flippers', 1454, 'Try to make both the same size.', null),
  ('flipper-the-whale', 4, 'Tail', 1674, 'Count stitches out loud.', null),
  ('flipper-the-whale', 5, 'Finished look', 2446, 'Weave in the ends and give Flipper a squeeze.', null),
  ('sad-kitty', 1, 'Supplies', 47, 'Lay everything out before you start.', null),
  ('sad-kitty', 2, 'Round 1', 65, 'Count stitches out loud.', null),
  ('sad-kitty', 3, 'Ears (round 5)', 549, 'Count stitches out loud.', null),
  ('sad-kitty', 4, 'Round 6 onward', 710, 'Use a stitch marker at the start of each round.', null),
  ('sad-kitty', 5, 'Embroider the nose', 1087, 'Take your time; you can redo a stitch.', null),
  ('sad-kitty', 6, 'Safety eyes', 1176, 'Check both eyes are level before you lock them.', null),
  ('sad-kitty', 7, 'Secure the ears', 1343, 'Give each ear a gentle tug to check it.', null),
  ('sad-kitty', 8, 'Finish the body', 1944, 'Stuff firmly so Mochi stays huggable.', null),
  ('sad-kitty', 9, 'Tail', 2019, 'Count stitches out loud.', null),
  ('sad-kitty', 10, 'Whiskers', 2182, 'Trim whiskers a little at a time.', null),
  ('lenny-the-octopus', 1, 'Materials', 0, 'Lenny is big. Check you have enough yarn.', null),
  ('lenny-the-octopus', 2, 'Eight tentacles', 58, 'Tick each one off as you finish it.', null),
  ('lenny-the-octopus', 3, 'Join the tentacles', 2345, 'Lay them all out before joining.', null),
  ('lenny-the-octopus', 4, 'Body', 28, 'Count stitches out loud.', 'MYGPSd7i_FI'),
  ('lenny-the-octopus', 5, 'Head', 566, 'Stuff a little at a time as you go.', 'MYGPSd7i_FI'),
  ('lenny-the-octopus', 6, 'Place the eyes', 1274, 'Check both eyes are level before you lock them.', 'MYGPSd7i_FI'),
  ('lenny-the-octopus', 7, 'Finish the head', 1315, 'Count stitches out loud.', 'MYGPSd7i_FI'),
  ('lenny-the-octopus', 8, 'Starfish', 2327, 'Count stitches out loud.', 'MYGPSd7i_FI'),
  ('lenny-the-octopus', 9, 'Outline the eyes and add the starfish', 2818, 'Pin the starfish before you attach it.', 'MYGPSd7i_FI')
) as s (slug, n, title, secs, tip, video)
join public.projects p on p.slug = s.slug;

insert into public.badges (slug, name, description) values
  ('hello-maker', 'Hello, Maker!', 'Finished the welcome quiz'),
  ('first-stitch', 'First Stitch', 'Finished a first step'),
  ('first-friend', 'First Friend', 'First plushie donated'),
  ('speedy-maker', 'Speedy Maker', 'Finished a kit before its due date'),
  ('streak-star', 'Streak Star', 'Kept a 4-week streak'),
  ('photo-star', 'Photo Star', 'Shared 5 progress photos'),
  ('mentor', 'Mentor', 'Helped a beginner finish'),
  ('theme-champion', 'Theme Champion', 'Finished a monthly challenge'),
  ('master-maker', 'Master Maker', 'Reached 2,000 points');

insert into public.rewards (name, cost) values -- [PLACEHOLDER: prize budget]
  ('Sticker pack', 300), ('Instagram shoutout with your plushie', 500), ('Exclusive pattern or early access', 800),
  ('Bluemont keychain or tote', 1200), ('Volunteer-hours certificate + name on the Makers Wall', 2000);

insert into public.fundraisers (title, active) values ('Holiday drive', true); -- [PLACEHOLDER: goal]

insert into public.settings (key, value) values
  ('help_routing', '{"stuck": "Learning team (experienced makers)", "kit": "Kit logistics officer", "drop_off": "Your chapter lead", "other": "Bluemont officers"}'),
  ('kit_days', '{"due": 21, "reminder": 10, "extension": 7, "overdue": 28, "outreach": 42}');
