-- Elio admin dashboard.
-- Run after 001_waitlist.sql and 002_elio_mvp.sql.
-- Grant access by setting app_metadata server-side, for example through a
-- trusted Supabase admin process: { "role": "admin" }.

create or replace function public.get_elio_admin_dashboard()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  result jsonb;
begin
  if auth.uid() is null
     or not (
       (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
       or (auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin'
     ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'waitlist', jsonb_build_object(
      'total', (select count(*) from public.waitlist_users),
      'last_7_days', (select count(*) from public.waitlist_users where created_at >= now() - interval '7 days')
    ),
    'users', jsonb_build_object(
      'total', (select count(*) from public.profiles),
      'last_7_days', (select count(*) from public.profiles where created_at >= now() - interval '7 days')
    ),
    'businesses', jsonb_build_object(
      'total', (select count(*) from public.businesses),
      'last_7_days', (select count(*) from public.businesses where created_at >= now() - interval '7 days')
    ),
    'recent_waitlist', coalesce((
      select jsonb_agg(row_to_json(recent)::jsonb order by recent.created_at desc)
      from (
        select full_name, email, business_name, business_type, business_size, created_at
        from public.waitlist_users
        order by created_at desc
        limit 8
      ) recent
    ), '[]'::jsonb),
    'recent_businesses', coalesce((
      select jsonb_agg(row_to_json(recent)::jsonb order by recent.created_at desc)
      from (
        select b.name, b.industry, b.size, b.created_at, p.email as owner_email
        from public.businesses b
        left join public.profiles p on p.id = b.owner_id
        order by b.created_at desc
        limit 8
      ) recent
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.get_elio_admin_dashboard() from public;
grant execute on function public.get_elio_admin_dashboard() to authenticated;

comment on function public.get_elio_admin_dashboard() is
  'Returns Elio-wide operational metrics only to users with server-managed admin app_metadata.';
