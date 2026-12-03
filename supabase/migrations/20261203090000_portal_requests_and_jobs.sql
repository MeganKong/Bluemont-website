-- Owner: Megan. The longer shelter request form, officer notices, account
-- switch-off, and the daily jobs (reminders and streaks).
--
-- NOT YET APPLIED to the live database. Try it on a test project first.

-- ── Shelter requests: new answers and a status ───────────────────────────
alter table public.plushie_requests
  add column org_type text check (org_type in ('Shelter', 'Hospital', 'School', 'Foster agency', 'Other')),
  add column contact_role text check (char_length(contact_role) <= 100),
  add column phone text check (char_length(phone) <= 40),
  add column handmade text check (handmade in ('Yes', 'No', 'Not sure')),
  add column requirements text check (char_length(requirements) <= 1000),
  add column needed_by date,
  add column delivery text check (delivery in ('Deliver to us', 'We can pick up', 'Either works')),
  add column status text not null default 'new'
    check (status in ('new', 'contacted', 'scheduled', 'delivered', 'declined'));

-- The public can fill in the answers, but never the status.
grant insert (org_type, contact_role, phone, handmade, requirements, needed_by, delivery)
  on public.plushie_requests to anon, authenticated;
grant update (status) on public.plushie_requests to authenticated;

create policy "Officers set request status"
  on public.plushie_requests for update to authenticated
  using ((select public.is_officer())) with check ((select public.is_officer()));

-- Used so a reminder is only ever created once.
alter table public.notifications add column dedupe_key text unique;

-- Tell officers about a new request.
create function public.notify_officers_of_request()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  select p.id, 'message', 'New shelter request', left(new.organization, 200) || ' asked for plushies.', 'Open', '/admin'
  from public.user_roles r join public.profiles p on p.id = r.user_id
  where r.role = 'officer';
  return new;
end;
$$;
revoke execute on function public.notify_officers_of_request() from public, anon, authenticated;
create trigger plushie_requests_notify
  after insert on public.plushie_requests for each row execute function public.notify_officers_of_request();

-- ── Officers can switch an account off or on ─────────────────────────────
create function public.set_account_active(volunteer uuid, active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_officer() then raise exception 'Officers only'; end if;
  update public.profiles set deactivated_at = case when active then null else now() end where id = volunteer;
end;
$$;
revoke execute on function public.set_account_active(uuid, boolean) from public, anon;
grant execute on function public.set_account_active(uuid, boolean) to authenticated;

-- ── Daily jobs ───────────────────────────────────────────────────────────
-- Same rules as src/lib/volunteer: reminders at day 10 and 21 after a kit is
-- received, officers told at day 42, and streaks recounted. (Overdue at day
-- 28 is worked out when the officer view reads the kits.)
create function public.run_daily_portal_jobs()
returns void language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Los_Angeles')::date;
  this_monday date := date_trunc('week', now() at time zone 'America/Los_Angeles')::date;
  person record;
  week date;
  first_week date;
  weeks integer;
  frozen date[];
begin
  insert into public.notifications (user_id, type, title, body, action_label, action_url, dedupe_key)
  select k.volunteer_id, 'kit', 'How is ' || p.plushie_name || ' coming along?', 'Here''s the video for your next step.',
         'Watch next step', '/portal/learn/' || p.slug, 'day10:' || k.id
  from public.kits k join public.projects p on p.id = k.project_id
  where k.status in ('received', 'in_progress') and today - (k.received_at at time zone 'America/Los_Angeles')::date >= 10
  on conflict (dedupe_key) do nothing;

  insert into public.notifications (user_id, type, title, body, action_label, action_url, dedupe_key)
  select k.volunteer_id, 'kit', 'Need more time?', 'You can add one extra week with one tap.',
         'Extend my kit', '/portal/plushies', 'day21:' || k.id
  from public.kits k
  where k.status in ('received', 'in_progress') and not k.extended
    and today - (k.received_at at time zone 'America/Los_Angeles')::date >= 21
  on conflict (dedupe_key) do nothing;

  insert into public.notifications (user_id, type, title, body, action_label, action_url, dedupe_key)
  select o.user_id, 'kit', 'A kit needs outreach', v.first_name || '''s kit has been out for 6 weeks.',
         'Open', '/admin', 'day42:' || k.id || ':' || o.user_id
  from public.kits k
  join public.profiles v on v.id = k.volunteer_id
  cross join public.user_roles o
  where o.role = 'officer' and k.status in ('received', 'in_progress')
    and today - (k.received_at at time zone 'America/Los_Angeles')::date >= 42
  on conflict (dedupe_key) do nothing;

  -- Streaks: weeks in a row with a step. One missed week per month is forgiven.
  for person in select id from public.profiles loop
    select min(date_trunc('week', completed_at at time zone 'America/Los_Angeles')::date)
      into first_week from public.step_progress where volunteer_id = person.id;
    week := this_monday;
    weeks := 0;
    frozen := '{}';
    if not exists (select 1 from public.step_progress where volunteer_id = person.id
        and date_trunc('week', completed_at at time zone 'America/Los_Angeles')::date = week) then
      week := week - 7;
    end if;
    while first_week is not null and week >= first_week loop
      if exists (select 1 from public.step_progress where volunteer_id = person.id
          and date_trunc('week', completed_at at time zone 'America/Los_Angeles')::date = week) then
        weeks := weeks + 1;
      elsif not (date_trunc('month', week)::date = any (frozen)) then
        frozen := frozen || date_trunc('month', week)::date;
      else
        exit;
      end if;
      week := week - 7;
    end loop;
    update public.profiles set
      streak_weeks = weeks,
      streak_freezes_left = case when date_trunc('month', today)::date = any (frozen) then 0 else 1 end,
      last_active_week = (select max(date_trunc('week', completed_at at time zone 'America/Los_Angeles')::date)
                          from public.step_progress where volunteer_id = person.id)
    where id = person.id;
  end loop;
end;
$$;
revoke execute on function public.run_daily_portal_jobs() from public, anon, authenticated;
grant execute on function public.run_daily_portal_jobs() to service_role;

-- Run it every morning (15:00 UTC), where the database supports scheduling.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('bluemont-portal-daily', '0 15 * * *', 'select public.run_daily_portal_jobs()');
  end if;
end $$;
