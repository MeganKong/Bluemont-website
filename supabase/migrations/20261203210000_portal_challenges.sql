-- Owner: Megan. Monthly challenges and mentor points. Officers run challenges
-- and say who finished; volunteers join.

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  description text not null check (char_length(description) between 1 and 300),
  ends_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.challenge_joins (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  volunteer_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (challenge_id, volunteer_id)
);
create index challenge_joins_volunteer_id_idx on public.challenge_joins (volunteer_id);

alter table public.challenges enable row level security;
alter table public.challenge_joins enable row level security;
revoke all on public.challenges, public.challenge_joins from anon, authenticated;
grant all on public.challenges, public.challenge_joins to service_role;
grant select, insert, update, delete on public.challenges, public.challenge_joins to authenticated;

create policy "Read challenges" on public.challenges for select to authenticated using (true);
create policy "Officers manage challenges" on public.challenges for all to authenticated
  using ((select public.is_officer())) with check ((select public.is_officer()));
create policy "See challenge joins" on public.challenge_joins for select to authenticated
  using (volunteer_id = (select auth.uid()) or (select public.is_officer()));
create policy "Officers manage challenge joins" on public.challenge_joins for all to authenticated
  using ((select public.is_officer())) with check ((select public.is_officer()));

create function public.join_challenge(challenge uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := public.portal_me();
begin
  if not exists (select 1 from public.challenges c where c.id = challenge and c.active
      and c.ends_on >= (now() at time zone 'America/Los_Angeles')::date) then
    raise exception 'That challenge has ended';
  end if;
  insert into public.challenge_joins (challenge_id, volunteer_id) values (challenge, me.id)
  on conflict (challenge_id, volunteer_id) do nothing;
end;
$$;

create function public.officer_complete_challenge(entry uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
  name text;
begin
  if not coalesce(public.is_officer(), false) then raise exception 'Officers only'; end if;
  update public.challenge_joins j set completed_at = now() from public.challenges c
    where j.id = entry and j.completed_at is null and c.id = j.challenge_id
    returning j.volunteer_id, c.title into who, name;
  if who is null then raise exception 'Already marked. Refresh the page'; end if;
  perform public.portal_award(who, 'theme:' || entry, 75);
  perform public.portal_badge(who, 'theme-champion');
  perform public.portal_auto_badges(who);
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  values (who, 'reward', 'Challenge finished!', left(name, 80) || ': +75 points.', 'See rewards', '/portal/rewards');
end;
$$;

-- Once per beginner helped, so officers name who was helped.
create function public.officer_award_mentor(mentor uuid, beginner uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_officer(), false) then raise exception 'Officers only'; end if;
  if mentor = beginner or not exists (select 1 from public.profiles where id = mentor)
    or not exists (select 1 from public.profiles where id = beginner) then
    raise exception 'Pick two different volunteers';
  end if;
  if exists (select 1 from public.points_ledger where volunteer_id = mentor and reason = 'mentor:' || beginner) then
    raise exception 'Already awarded for that beginner';
  end if;
  perform public.portal_award(mentor, 'mentor:' || beginner, 50);
  perform public.portal_badge(mentor, 'mentor');
  perform public.portal_auto_badges(mentor);
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  values (mentor, 'reward', 'Thanks for mentoring!', '+50 points.', 'See rewards', '/portal/rewards');
end;
$$;

revoke execute on function public.join_challenge(uuid), public.officer_complete_challenge(uuid), public.officer_award_mentor(uuid, uuid) from public, anon;
grant execute on function public.join_challenge(uuid), public.officer_complete_challenge(uuid), public.officer_award_mentor(uuid, uuid) to authenticated;
