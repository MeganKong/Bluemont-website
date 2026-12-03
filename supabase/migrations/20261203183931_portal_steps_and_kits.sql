-- Owner: Megan. Portal stages A and B: the quiz, project steps, points and
-- kits save for real. Volunteers still can't write to these tables directly;
-- they call the functions below, which check the rules in
-- src/lib/volunteer/game.ts. Volunteers are 8 or older. Under 13s can save
-- once an officer has recorded a parent's permission. Progress and finished
-- photos go in a private storage bucket.

-- Steps can be done without a kit, once each.
alter table public.step_progress drop constraint step_progress_pkey;
alter table public.step_progress alter column kit_id drop not null;
alter table public.step_progress add primary key (volunteer_id, step_id);

alter table public.kits
  add column nudged_at timestamptz,
  add column last_activity_at timestamptz not null default now();

-- ── Helpers (not callable from the website) ──────────────────────────────

-- The signed-in volunteer, if allowed to save. Locks their row so two quick
-- clicks are handled one at a time.
create function public.portal_me()
returns public.profiles language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'Please sign in'; end if;
  if me.deactivated_at is not null then raise exception 'This account is turned off'; end if;
  if me.is_under_13 is null then raise exception 'Please answer the age question first'; end if;
  if me.is_under_13 and me.parent_consent_at is null then raise exception 'A parent needs to say OK first'; end if;
  return me;
end;
$$;

-- May the signed-in person add photos? Same rule as saving.
create function public.portal_can_save()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and deactivated_at is null
      and (is_under_13 = false or parent_consent_at is not null)
  );
$$;

-- A photo being saved must be uploaded, in the volunteer's own folder, and
-- not used before.
create function public.portal_check_photo(volunteer uuid, photo text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if photo is null then return; end if;
  if split_part(photo, '/', 1) <> volunteer::text
    or not exists (select 1 from storage.objects where bucket_id = 'portal-photos' and name = photo)
    or exists (select 1 from public.step_progress where photo_url = photo)
    or exists (select 1 from public.kits where finished_photo_url = photo)
  then raise exception 'That photo didn''t upload. Try again'; end if;
end;
$$;

-- Points are paid once per key.
create function public.portal_award(volunteer uuid, key text, amount integer)
returns void language sql security definer set search_path = '' as $$
  insert into public.points_ledger (volunteer_id, amount, reason, ref_id)
  values (volunteer, amount, key, volunteer)
  on conflict (volunteer_id, reason, ref_id) do nothing;
$$;

create function public.portal_badge(volunteer uuid, badge text)
returns void language sql security definer set search_path = '' as $$
  insert into public.user_badges (volunteer_id, badge_id)
  select volunteer, id from public.badges where slug = badge
  on conflict do nothing;
$$;

create function public.portal_earned(volunteer uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount) filter (where amount > 0), 0)::integer
  from public.points_ledger where volunteer_id = volunteer;
$$;

create function public.portal_finished(volunteer uuid, project uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) > 0 and count(*) = count(p.step_id)
  from public.project_steps s
  left join public.step_progress p on p.step_id = s.id and p.volunteer_id = volunteer
  where s.project_id = project;
$$;

-- The volunteer's path, in order, with what's unlocked. "spot" counts the
-- warm-up and First Friends from 0.
create function public.portal_path(volunteer uuid)
returns table (project_id uuid, slug text, step_in_path integer, unlocked boolean, on_path boolean, finished boolean)
language sql stable security definer set search_path = '' as $$
  with me as (select skill_level from public.profiles where id = volunteer),
  ordered as (
    select p.id, p.slug, p.track = 'master_makers' as master, p.sort_order,
      (row_number() over (partition by p.track = 'master_makers' order by p.sort_order) - 1)::integer as spot,
      public.portal_finished(volunteer, p.id) as done
    from public.projects p
    where p.is_published and p.track in ('warmup', 'first_friends', 'master_makers')
  ),
  facts as (
    select coalesce(me.skill_level = 'advanced', false) as advanced,
      case when me.skill_level = 'intermediate' then 2 else 0 end as start_at,
      coalesce(me.skill_level = 'advanced', false)
        or not exists (select 1 from ordered where not master and not done) as masters
    from me
  )
  select o.id, o.slug,
    (row_number() over (order by o.master, o.sort_order))::integer,
    case when o.master then f.masters
      else f.advanced or o.spot <= f.start_at
        or coalesce((select b.done from ordered b where not b.master and b.spot = o.spot - 1), false) end,
    case when o.master then f.masters else o.spot >= f.start_at end,
    o.done
  from ordered o cross join facts f;
$$;

-- Weeks in a row with a step; one missed week per month is forgiven.
create function public.portal_streak(volunteer uuid)
returns integer language plpgsql stable security definer set search_path = '' as $$
declare
  active date[];
  oldest date;
  week date := date_trunc('week', now() at time zone 'America/Los_Angeles')::date;
  weeks integer := 0;
  frozen date[] := '{}';
begin
  select array_agg(distinct date_trunc('week', completed_at at time zone 'America/Los_Angeles')::date),
         min(date_trunc('week', completed_at at time zone 'America/Los_Angeles')::date)
    into active, oldest from public.step_progress where volunteer_id = volunteer;
  if oldest is null then return 0; end if;
  if not week = any (active) then week := week - 7; end if;
  while week >= oldest loop
    if week = any (active) then weeks := weeks + 1;
    elsif not date_trunc('month', week)::date = any (frozen) then frozen := frozen || date_trunc('month', week)::date;
    else exit;
    end if;
    week := week - 7;
  end loop;
  return weeks;
end;
$$;

create function public.portal_auto_badges(volunteer uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.portal_streak(volunteer) >= 4 then perform public.portal_badge(volunteer, 'streak-star'); end if;
  if public.portal_earned(volunteer) >= 2000 then perform public.portal_badge(volunteer, 'master-maker'); end if;
end;
$$;

-- Kits a volunteer may hold at once: 1, or 2 from Maker level (800 points).
create function public.portal_has_room(volunteer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < case when public.portal_earned(volunteer) >= 800 then 2 else 1 end
  from public.kits where volunteer_id = volunteer and status in ('packed', 'received', 'in_progress');
$$;

-- ── Stage A: quiz and steps ──────────────────────────────────────────────
create function public.finish_my_quiz(skill text, delivery text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := public.portal_me();
begin
  if skill is null or delivery is null then raise exception 'Please answer every question'; end if;
  update public.profiles set skill_level = skill, delivery_pref = delivery where id = me.id;
  perform public.portal_award(me.id, 'quiz', 20);
  perform public.portal_badge(me.id, 'hello-maker');
end;
$$;

-- step_number must be the next one, so a double click can't skip ahead.
create function public.complete_my_step(project_slug text, step_number integer, photo text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.portal_me();
  target record;
  done integer;
  total integer;
  step uuid;
  track_name text;
begin
  select * into target from public.portal_path(me.id) p where p.slug = project_slug;
  if not found or not target.unlocked then raise exception 'That project is locked'; end if;
  select count(*) into done from public.step_progress p join public.project_steps s on s.id = p.step_id
    where p.volunteer_id = me.id and s.project_id = target.project_id;
  if step_number is distinct from done + 1 then raise exception 'That step is already saved. Refresh the page'; end if;
  select count(*) into total from public.project_steps s where s.project_id = target.project_id;
  select s.id into step from public.project_steps s
    where s.project_id = target.project_id order by s.sort_order offset done limit 1;
  if step is null then raise exception 'That project is finished'; end if;

  perform public.portal_check_photo(me.id, photo);
  insert into public.step_progress (volunteer_id, step_id, photo_url) values (me.id, step, photo);
  perform public.portal_award(me.id, 'step:' || project_slug || ':' || done, 10);
  if photo is not null then
    perform public.portal_award(me.id, 'photo:' || project_slug || ':' || done, 5);
    if (select count(*) from public.step_progress where volunteer_id = me.id and photo_url is not null) >= 5 then
      perform public.portal_badge(me.id, 'photo-star');
    end if;
  end if;
  if done + 1 = total then
    select track into track_name from public.projects where id = target.project_id;
    perform public.portal_award(me.id, 'finish:' || project_slug, case when track_name = 'warmup' then 50 else 100 end);
  end if;
  update public.kits set status = 'in_progress', last_activity_at = now()
    where volunteer_id = me.id and project_id = target.project_id and status in ('received', 'in_progress');
  update public.profiles set streak_weeks = public.portal_streak(me.id),
    last_active_week = date_trunc('week', now() at time zone 'America/Los_Angeles')::date where id = me.id;
  perform public.portal_badge(me.id, 'first-stitch');
  perform public.portal_auto_badges(me.id);
end;
$$;

-- ── Stage B: kits, volunteer side ────────────────────────────────────────
create function public.request_my_kit(delivery text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.portal_me();
  next_project uuid;
begin
  if me.skill_level is null then raise exception 'Take the quiz first'; end if;
  if exists (select 1 from public.kits where volunteer_id = me.id and status = 'requested') then
    raise exception 'You already have a request waiting';
  end if;
  select p.project_id into next_project from public.portal_path(me.id) p
    where p.on_path and not p.finished
      and not exists (select 1 from public.kits k where k.volunteer_id = me.id and k.project_id = p.project_id)
    order by p.step_in_path limit 1;
  if next_project is null then raise exception 'No new kit to request yet'; end if;
  insert into public.kits (volunteer_id, project_id, delivery) values (me.id, next_project, delivery);
  update public.profiles set delivery_pref = delivery where id = me.id;
end;
$$;

-- Moves my kit one stage: received → in progress → finished → dropped off.
create function public.advance_my_kit(kit uuid, from_status text, photo text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.portal_me();
  mine public.kits;
begin
  select * into mine from public.kits k where k.id = kit and k.volunteer_id = me.id for update;
  if mine.id is null or mine.status is distinct from from_status then raise exception 'That kit has changed. Refresh the page'; end if;
  if mine.status = 'received' then
    update public.kits set status = 'in_progress', last_activity_at = now() where id = kit;
  elsif mine.status = 'in_progress' then
    if not public.portal_finished(me.id, mine.project_id) then raise exception 'Finish all the steps first'; end if;
    perform public.portal_check_photo(me.id, photo);
    update public.kits set status = 'finished', finished_photo_url = photo, last_activity_at = now() where id = kit;
    if mine.due_date >= (now() at time zone 'America/Los_Angeles')::date then
      perform public.portal_award(me.id, 'early:' || kit, 50);
      perform public.portal_badge(me.id, 'speedy-maker');
      perform public.portal_auto_badges(me.id);
    end if;
  elsif mine.status = 'finished' then
    update public.kits set status = 'dropped_off', last_activity_at = now() where id = kit;
  else
    raise exception 'An officer does the next part';
  end if;
end;
$$;

create function public.extend_my_kit(kit uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := public.portal_me();
begin
  update public.kits set extended = true, due_date = due_date + 7, last_activity_at = now()
    where id = kit and volunteer_id = me.id and not extended and due_date is not null
      and status in ('received', 'in_progress');
  if not found then raise exception 'This kit can''t be extended'; end if;
end;
$$;

-- ── Stage B: kits, officer side ──────────────────────────────────────────
create function public.officer_kit_action(kit uuid, action text, new_volunteer uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target public.kits;
  project public.projects;
  today date := (now() at time zone 'America/Los_Angeles')::date;
  title text;
  body text;
begin
  if not coalesce(public.is_officer(), false) then raise exception 'Officers only'; end if;
  select * into target from public.kits k where k.id = kit for update;
  if target.id is null then raise exception 'Kit not found'; end if;
  select * into project from public.projects p where p.id = target.project_id;

  if action = 'pack' and target.status = 'requested' then
    perform 1 from public.profiles where id = target.volunteer_id for update;
    if not public.portal_has_room(target.volunteer_id) then raise exception 'Waiting on their current kit'; end if;
    update public.kits set status = 'packed', packed_at = now(), last_activity_at = now() where id = kit;
    title := 'Your kit is packed'; body := project.title || ' is ready for you.';
  elsif action = 'receive' and target.status = 'packed' then
    update public.kits set status = 'received', received_at = now(), due_date = today + 21, last_activity_at = now() where id = kit;
    title := 'Your kit arrived'; body := 'Have fun making ' || project.plushie_name || '!';
  elsif action = 'nudge' and target.status in ('received', 'in_progress') and target.nudged_at is null then
    update public.kits set nudged_at = now() where id = kit;
    title := 'How is ' || project.plushie_name || ' coming along?'; body := 'An officer is checking in. Ask if you need help.';
  elsif action = 'extend' and target.status in ('received', 'in_progress') and not target.extended and target.due_date is not null then
    update public.kits set extended = true, due_date = due_date + 7 where id = kit;
  elsif action = 'collect' and target.status = 'finished' then
    update public.kits set status = 'dropped_off', last_activity_at = now() where id = kit;
  elsif action = 'donate' and target.status = 'dropped_off' then
    update public.kits set status = 'donated', donated_at = now(), last_activity_at = now() where id = kit;
    perform public.portal_award(target.volunteer_id, 'donated:' || kit, 150);
    perform public.portal_badge(target.volunteer_id, 'first-friend');
    perform public.portal_auto_badges(target.volunteer_id);
    title := project.plushie_name || ' was donated!'; body := '+150 points. Thank you!';
  elsif action = 'reassign' and target.status in ('packed', 'received', 'in_progress') then
    perform 1 from public.profiles p where p.id = new_volunteer and p.deactivated_at is null
      and (p.is_under_13 = false or p.parent_consent_at is not null) for update;
    if not found or new_volunteer = target.volunteer_id then raise exception 'Pick another active volunteer'; end if;
    if not public.portal_has_room(new_volunteer) then raise exception 'They already have a kit'; end if;
    update public.kits set volunteer_id = new_volunteer, status = 'packed', packed_at = now(), received_at = null,
      due_date = null, extended = false, nudged_at = null, last_activity_at = now() where id = kit;
    target.volunteer_id := new_volunteer;
    title := 'A kit is yours'; body := project.title || ' is packed for you.';
  else
    raise exception 'That kit has changed. Refresh the page';
  end if;

  if title is not null then
    insert into public.notifications (user_id, type, title, body, action_label, action_url)
    values (target.volunteer_id, 'kit', title, body, 'See my kit', '/portal/plushies');
  end if;
end;
$$;

-- ── Private photo storage ────────────────────────────────────────────────
-- Photos are shown only through short-lived private links, to the volunteer
-- who took them and to officers. The website shrinks them before uploading.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portal-photos', 'portal-photos', false, 5242880, array['image/jpeg']);

create policy "Portal: add photos to own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'portal-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.portal_can_save()));

create policy "Portal: see own photos, officers see all"
  on storage.objects for select to authenticated
  using (bucket_id = 'portal-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_officer())));

-- Volunteers can only remove a photo that was never saved (a failed save).
create policy "Portal: remove unused photos, officers remove any"
  on storage.objects for delete to authenticated
  using (bucket_id = 'portal-photos'
    and ((select public.is_officer()) or (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and not exists (select 1 from public.step_progress s where s.photo_url = storage.objects.name)
      and not exists (select 1 from public.kits k where k.finished_photo_url = storage.objects.name))));

-- ── Who may call what ────────────────────────────────────────────────────
revoke execute on function
  public.portal_me(), public.portal_award(uuid, text, integer), public.portal_badge(uuid, text),
  public.portal_earned(uuid), public.portal_finished(uuid, uuid), public.portal_path(uuid),
  public.portal_streak(uuid), public.portal_auto_badges(uuid), public.portal_has_room(uuid),
  public.portal_check_photo(uuid, text)
  from public, anon, authenticated;
revoke execute on function
  public.finish_my_quiz(text, text), public.complete_my_step(text, integer, text), public.request_my_kit(text),
  public.advance_my_kit(uuid, text, text), public.extend_my_kit(uuid), public.officer_kit_action(uuid, text, uuid), public.portal_can_save()
  from public, anon;
grant execute on function
  public.finish_my_quiz(text, text), public.complete_my_step(text, integer, text), public.request_my_kit(text),
  public.advance_my_kit(uuid, text, text), public.extend_my_kit(uuid), public.officer_kit_action(uuid, text, uuid), public.portal_can_save()
  to authenticated;
