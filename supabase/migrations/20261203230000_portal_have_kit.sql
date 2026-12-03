-- Owner: Megan. "I already have my kit": some volunteers got a crochet kit
-- before the portal. They add it themselves, officers are told, and holding it
-- opens that project.

create function public.report_my_kit(project_slug text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.portal_me();
  project public.projects;
  mine public.kits;
  today date := (now() at time zone 'America/Los_Angeles')::date;
begin
  if me.skill_level is null then raise exception 'Take the quiz first'; end if;
  select * into project from public.projects p where p.slug = project_slug and p.is_published;
  if project.id is null then raise exception 'Pick a project'; end if;
  if exists (select 1 from public.kits k where k.volunteer_id = me.id and k.project_id = project.id and k.received_at is not null) then
    raise exception 'That kit is already in My Plushies';
  end if;
  -- A kit they had asked for becomes the one they have.
  select * into mine from public.kits k where k.volunteer_id = me.id and k.project_id = project.id limit 1;
  if mine.status is distinct from 'packed' and not public.portal_has_room(me.id) then
    raise exception 'Finish the kit you have first';
  end if;
  if mine.id is null then
    insert into public.kits (volunteer_id, project_id, delivery, status, received_at, due_date)
    values (me.id, project.id, coalesce(me.delivery_pref, 'chapter_box'), 'received', now(), today + 21);
  else
    update public.kits set status = 'received', received_at = now(), due_date = today + 21, last_activity_at = now() where id = mine.id;
  end if;
  perform public.portal_tell_officers('Volunteer already has a kit', me.first_name || ' added a ' || project.title || ' kit they already have.');
end;
$$;
revoke execute on function public.report_my_kit(text) from public, anon;
grant execute on function public.report_my_kit(text) to authenticated;

-- ── Holding a kit opens its project ──────────────────────────────────────
create or replace function public.portal_path(volunteer uuid)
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
    -- Holding a kit for a project opens it.
    exists (select 1 from public.kits k where k.volunteer_id = volunteer and k.project_id = o.id and k.received_at is not null)
    or case when o.master then f.masters
      else f.advanced or o.spot <= f.start_at
        or coalesce((select b.done from ordered b where not b.master and b.spot = o.spot - 1), false) end,
    case when o.master then f.masters else o.spot >= f.start_at end,
    o.done
  from ordered o cross join facts f;
$$;

-- ── Early bonus only for kits officers packed ───────────────────────────
create or replace function public.advance_my_kit(kit uuid, from_status text, photo text default null)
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
    -- No early bonus for kits the volunteer added themselves (never packed).
    if mine.packed_at is not null and mine.due_date >= (now() at time zone 'America/Los_Angeles')::date then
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
