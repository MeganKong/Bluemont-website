-- Read-only report for Megan's Brief: counts only, no names, emails or messages.
-- Callable with the site's public key, but it answers only to the Brief's secret code (stored here as a one-way hash).
create table if not exists public.brief_access (
  token_hash text primary key,
  added_at timestamptz not null default now()
);
alter table public.brief_access enable row level security;
revoke all on public.brief_access from anon, authenticated;
insert into public.brief_access (token_hash) values ('13d96f132090267a50029b04cb09452c5bff6e6c79ca2b5f22034cc150e213b4') on conflict do nothing;

create or replace function public.brief_stats(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  wk date := date_trunc('week', now() at time zone 'America/Los_Angeles')::date;
begin
  if not exists (select 1 from public.brief_access a where a.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'at', now(),
    'volunteers', (select count(*) from public.user_roles where role = 'volunteer'),
    'volunteers_new_7d', (select count(*) from public.user_roles r join auth.users u on u.id = r.user_id where r.role = 'volunteer' and u.created_at >= now() - interval '7 days'),
    'kits_pending', (select count(*) from public.kit_requests where status = 'pending'),
    'kits_approved', (select count(*) from public.kit_requests where status = 'approved'),
    'kits_picked_up', (select count(*) from public.kit_requests where status = 'picked_up'),
    'hours_approved', (select coalesce(sum(hours), 0) from public.service_hours where status = 'approved'),
    'hours_pending', (select count(*) from public.service_hours where status = 'pending'),
    'lessons_done_7d', (select count(*) from public.lesson_progress where completed_at >= now() - interval '7 days'),
    'submissions_7d', (select count(*) from public.submissions where created_at >= now() - interval '7 days'),
    'submissions_waiting_feedback', (select count(*) from public.submissions s where s.status is null and not exists (select 1 from public.feedback fb where fb.submission_id = s.id)),
    'plushie_requests', (select count(*) from public.plushie_requests),
    'plushie_children', (select coalesce(sum(children), 0) from public.plushie_requests),
    'plushie_requests_7d', (select count(*) from public.plushie_requests where created_at >= now() - interval '7 days'),
    'contact_messages_7d', (select count(*) from public.contact_messages where created_at >= now() - interval '7 days'),
    'officer_checkins_this_week', (select count(*) from public.check_ins where week_of = wk),
    'officers', (select count(*) from public.user_roles where role = 'officer'),
    'low_stock', (select coalesce(jsonb_agg(jsonb_build_object('item', name, 'qty', quantity)), '[]'::jsonb) from public.stock_items where quantity <= low_stock_at)
  );
end;
$$;
revoke all on function public.brief_stats(text) from public;
grant execute on function public.brief_stats(text) to anon, authenticated;
