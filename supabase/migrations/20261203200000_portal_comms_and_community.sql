-- Owner: Megan. Portal stages C to E: rewards, inbox and help, announcements
-- and community save for real. Same pattern as stages A and B: volunteers call
-- functions that check the rules; officers manage the tables.

alter table public.notifications add column event_date date;
alter table public.messages
  add column from_officer boolean not null default false,
  add column sender_name text not null default 'Volunteer' check (char_length(sender_name) <= 50);

-- A photo being saved must be uploaded, in the person's own folder, and not
-- used before (now also checks messages and community posts).
create or replace function public.portal_check_photo(volunteer uuid, photo text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if photo is null then return; end if;
  if split_part(photo, '/', 1) <> volunteer::text
    or not exists (select 1 from storage.objects where bucket_id = 'portal-photos' and name = photo)
    or exists (select 1 from public.step_progress where photo_url = photo)
    or exists (select 1 from public.kits where finished_photo_url = photo)
    or exists (select 1 from public.messages where photo_url = photo)
    or exists (select 1 from public.community_posts where photo_url = photo)
  then raise exception 'That photo didn''t upload. Try again'; end if;
end;
$$;

create function public.portal_tell_officers(title text, body text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  select p.id, 'message', left(title, 120), left(body, 1000), 'Open', '/admin'
  from public.user_roles r join public.profiles p on p.id = r.user_id where r.role = 'officer';
$$;

-- ── C: rewards ───────────────────────────────────────────────────────────
create function public.redeem_my_reward(reward_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.portal_me();
  reward public.rewards;
begin
  select * into reward from public.rewards r where r.name = reward_name and r.active;
  if reward.id is null then raise exception 'That reward isn''t available'; end if;
  if exists (select 1 from public.redemptions where volunteer_id = me.id and reward_id = reward.id) then
    raise exception 'You already claimed that';
  end if;
  if (select coalesce(sum(amount), 0) from public.points_ledger where volunteer_id = me.id) < reward.cost then
    raise exception 'Not enough points yet';
  end if;
  insert into public.redemptions (volunteer_id, reward_id) values (me.id, reward.id);
  perform public.portal_award(me.id, 'reward:' || reward.id, -reward.cost);
  perform public.portal_tell_officers('Reward to send', me.first_name || ' claimed ' || reward.name);
end;
$$;

create function public.officer_send_reward(redemption uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
  reward_name text;
begin
  if not coalesce(public.is_officer(), false) then raise exception 'Officers only'; end if;
  update public.redemptions r set status = 'sent' from public.rewards w
    where r.id = redemption and r.status = 'requested' and w.id = r.reward_id
    returning r.volunteer_id, w.name into who, reward_name;
  if who is null then raise exception 'Already sent. Refresh the page'; end if;
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  values (who, 'reward', left(reward_name || ' is on its way', 120), 'An officer just sent your reward.', 'See rewards', '/portal/rewards');
end;
$$;

-- ── D: help messages and calls ───────────────────────────────────────────
create function public.send_my_message(topic text, body text, photo text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.portal_me();
  thread uuid;
begin
  if coalesce(trim(body), '') = '' then raise exception 'Write a message first'; end if;
  if (select count(*) from public.messages m where m.sender_id = me.id and m.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'That''s a lot of messages. Try again in an hour';
  end if;
  perform public.portal_check_photo(me.id, photo);
  select t.id into thread from public.message_threads t
    where t.volunteer_id = me.id and t.topic = send_my_message.topic and t.status = 'open' limit 1;
  if thread is null then
    insert into public.message_threads (volunteer_id, topic, assigned_role)
    values (me.id, topic, (select value ->> send_my_message.topic from public.settings where key = 'help_routing'))
    returning id into thread;
  end if;
  insert into public.messages (thread_id, sender_id, sender_name, body, photo_url)
  values (thread, me.id, me.first_name, left(trim(body), 2000), photo);
  perform public.portal_tell_officers('New help message', me.first_name || ': ' || left(trim(body), 140));
end;
$$;

create function public.book_my_call()
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := public.portal_me();
begin
  if exists (select 1 from public.help_call_requests where volunteer_id = me.id and status = 'open') then return; end if;
  insert into public.help_call_requests (volunteer_id) values (me.id);
  perform public.portal_tell_officers('Call requested', me.first_name || ' asked for a 10-minute call');
end;
$$;

create function public.officer_reply(thread uuid, body text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  volunteer uuid;
  officer_name text;
begin
  if not coalesce(public.is_officer(), false) then raise exception 'Officers only'; end if;
  if coalesce(trim(body), '') = '' then raise exception 'Write a reply first'; end if;
  select t.volunteer_id into volunteer from public.message_threads t where t.id = thread;
  if volunteer is null then raise exception 'Conversation not found'; end if;
  select coalesce((select first_name from public.profiles where id = auth.uid()), 'Bluemont') into officer_name;
  insert into public.messages (thread_id, sender_id, sender_name, from_officer, body)
  values (thread, auth.uid(), officer_name, true, left(trim(body), 2000));
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  values (volunteer, 'message', officer_name || ' replied to you', left(trim(body), 140), 'Read', '/portal/help');
end;
$$;

-- ── E: community ─────────────────────────────────────────────────────────
-- Volunteers can't read each other's profiles, so this hands out only the
-- first name, chapter and level that go with a post.
create function public.community_feed()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.post order by x.created_at desc), '[]'::jsonb)
  from (
    select c.created_at, jsonb_build_object(
      'id', c.id, 'kind', c.kind, 'author_id', c.author_id, 'author', a.first_name, 'chapter', coalesce(h.name, ''),
      'title', c.title, 'status', c.status, 'tag', c.tag, 'url', c.url, 'photo', c.photo_url,
      'cheers', (select count(*) from public.post_cheers k where k.post_id = c.id),
      'cheered', exists (select 1 from public.post_cheers k where k.post_id = c.id and k.user_id = auth.uid()),
      'saves', (select count(*) from public.post_saves s where s.post_id = c.id),
      'saved', exists (select 1 from public.post_saves s where s.post_id = c.id and s.user_id = auth.uid()),
      'replies', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'author_id', r.author_id, 'author', ra.first_name, 'body', r.body, 'status', r.status,
          'earned', public.portal_earned(r.author_id),
          'officer', exists (select 1 from public.user_roles u where u.user_id = r.author_id and u.role = 'officer')
        ) order by r.created_at)
        from public.post_replies r join public.profiles ra on ra.id = r.author_id
        where r.post_id = c.id and (r.status = 'approved' or r.author_id = auth.uid() or public.is_officer())
      ), '[]'::jsonb)
    ) as post
    from public.community_posts c
    join public.profiles a on a.id = c.author_id
    left join public.chapters h on h.id = a.chapter_id
    where (public.portal_can_save() or public.is_officer())
      and (c.status = 'approved' or c.author_id = auth.uid() or public.is_officer())
    order by c.created_at desc limit 100
  ) x;
$$;

-- Everything a volunteer posts waits for an officer.
create function public.submit_my_post(kind text, title text, photo text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := public.portal_me();
begin
  if kind not in ('photo', 'question') or coalesce(trim(title), '') = '' or (kind = 'photo') <> (photo is not null) then
    raise exception 'Something is missing from your post';
  end if;
  if (select count(*) from public.community_posts c where c.author_id = me.id and c.status = 'pending') >= 5 then
    raise exception 'Wait for an officer to review your other posts first';
  end if;
  perform public.portal_check_photo(me.id, photo);
  insert into public.community_posts (author_id, kind, title, photo_url, tag)
  values (me.id, kind, left(trim(title), 120), photo, case when kind = 'photo' then 'New' end);
  perform public.portal_tell_officers('Community post to review', me.first_name || ' shared: ' || left(trim(title), 100));
end;
$$;

create function public.reply_to_post(post uuid, body text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  officer boolean := coalesce(public.is_officer(), false);
begin
  if officer then
    select * into me from public.profiles where id = auth.uid();
  else
    me := public.portal_me();
  end if;
  if coalesce(trim(body), '') = '' then raise exception 'Write a reply first'; end if;
  if not exists (select 1 from public.community_posts c where c.id = post and c.status = 'approved') then
    raise exception 'That post isn''t open for replies';
  end if;
  if not officer and (select count(*) from public.post_replies r where r.author_id = me.id and r.status = 'pending') >= 10 then
    raise exception 'Wait for an officer to review your other replies first';
  end if;
  insert into public.post_replies (post_id, author_id, body, status)
  values (post, me.id, left(trim(body), 1000), case when officer then 'approved' else 'pending' end);
end;
$$;

-- Cheer or save a post; doing it again takes it back.
create function public.toggle_my_mark(post uuid, mark text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := public.portal_me();
begin
  if not exists (select 1 from public.community_posts c where c.id = post and c.status = 'approved') then
    raise exception 'That post isn''t showing';
  end if;
  if mark = 'cheer' then
    delete from public.post_cheers where post_id = post and user_id = me.id;
    if not found then insert into public.post_cheers values (post, me.id); end if;
  elsif mark = 'save' then
    delete from public.post_saves where post_id = post and user_id = me.id;
    if not found then insert into public.post_saves values (post, me.id); end if;
  end if;
end;
$$;

-- Approved community photos can be seen by volunteers; others stay private.
create policy "Portal: see approved community photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'portal-photos'
    and (select public.portal_can_save())
    and exists (select 1 from public.community_posts c where c.photo_url = storage.objects.name and c.status = 'approved'));

drop policy "Portal: remove unused photos, officers remove any" on storage.objects;
create policy "Portal: remove unused photos, officers remove any"
  on storage.objects for delete to authenticated
  using (bucket_id = 'portal-photos'
    and ((select public.is_officer()) or (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and not exists (select 1 from public.step_progress s where s.photo_url = storage.objects.name)
      and not exists (select 1 from public.kits k where k.finished_photo_url = storage.objects.name)
      and not exists (select 1 from public.messages m where m.photo_url = storage.objects.name)
      and not exists (select 1 from public.community_posts c where c.photo_url = storage.objects.name))));

revoke execute on function public.portal_tell_officers(text, text) from public, anon, authenticated;
revoke execute on function
  public.redeem_my_reward(text), public.officer_send_reward(uuid), public.send_my_message(text, text, text),
  public.book_my_call(), public.officer_reply(uuid, text), public.community_feed(),
  public.submit_my_post(text, text, text), public.reply_to_post(uuid, text), public.toggle_my_mark(uuid, text)
  from public, anon;
grant execute on function
  public.redeem_my_reward(text), public.officer_send_reward(uuid), public.send_my_message(text, text, text),
  public.book_my_call(), public.officer_reply(uuid, text), public.community_feed(),
  public.submit_my_post(text, text, text), public.reply_to_post(uuid, text), public.toggle_my_mark(uuid, text)
  to authenticated;
