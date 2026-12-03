-- Owner: Megan. Tell officers when a volunteer under 13 needs a parent's
-- permission (at sign-up, or when an older account answers the age question).
-- The parent's email stays on the accounts page; it isn't copied here.

create function public.notify_officers_of_young_volunteer()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, type, title, body, action_label, action_url)
  select o.user_id, 'message', 'Parent permission needed',
    left(coalesce((select first_name from public.profiles where id = new.volunteer_id), 'A volunteer'), 50)
      || ' is under 13. Please ask their parent or guardian.',
    'Open', '/admin/live'
  from public.user_roles o join public.profiles p on p.id = o.user_id
  where o.role = 'officer';
  return new;
end;
$$;
revoke execute on function public.notify_officers_of_young_volunteer() from public, anon, authenticated;
create trigger parental_consent_requests_notify
  after insert on public.parental_consent_requests
  for each row execute function public.notify_officers_of_young_volunteer();
