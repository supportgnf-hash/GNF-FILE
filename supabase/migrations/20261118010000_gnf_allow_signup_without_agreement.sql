create or replace function public.gnf_require_current_member_agreement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_country_code text;
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') in ('ADMIN', 'SUPER_ADMIN') then
    return new;
  end if;

  v_country_code := upper(btrim(coalesce(new.raw_user_meta_data ->> 'country_code', '')));
  if not exists (
    select 1 from public.gnf_country_config
    where country_code = v_country_code and active = true
  ) then
    raise exception 'Choose an active membership country';
  end if;

  return new;
end;
$$;
