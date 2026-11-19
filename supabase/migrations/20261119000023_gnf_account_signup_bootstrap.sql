begin;

create table if not exists public.gnf_country_config (
  country_code text primary key check (country_code ~ '^[A-Z]{2}$'),
  country_name text not null check (length(btrim(country_name)) between 2 and 100),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  currency_symbol text not null check (length(currency_symbol) between 1 and 8),
  primary_language text not null,
  secondary_languages text[] not null default '{}',
  time_zone text not null default 'UTC',
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.gnf_country_config
  (country_code, country_name, currency_code, currency_symbol, primary_language, secondary_languages, time_zone, active)
values
  ('NL', 'Netherlands', 'EUR', '€', 'Dutch', array['English'], 'Europe/Amsterdam', true)
on conflict (country_code) do update set
  country_name = excluded.country_name,
  currency_code = excluded.currency_code,
  currency_symbol = excluded.currency_symbol,
  primary_language = excluded.primary_language,
  secondary_languages = excluded.secondary_languages,
  time_zone = excluded.time_zone,
  active = true,
  updated_at = now();

create table if not exists public.gnf_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  member_code text not null unique,
  full_name text not null default '' check (length(full_name) <= 100),
  phone text check (phone is null or length(phone) <= 30),
  country text not null default '',
  country_code text not null references public.gnf_country_config(country_code),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  preferred_language text not null default '',
  preferred_tier_id uuid,
  referral_code text not null unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.gnf_country_config enable row level security;
alter table public.gnf_profiles enable row level security;
grant usage on schema public to anon, authenticated, service_role;
grant select on public.gnf_country_config to anon, authenticated;
grant select on public.gnf_profiles to authenticated;
grant update (full_name, phone, preferred_tier_id, avatar_url) on public.gnf_profiles to authenticated;
grant all on public.gnf_country_config, public.gnf_profiles to service_role;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'gnf_country_config' and policyname = 'gnf_country_active_read'
  ) then
    create policy gnf_country_active_read on public.gnf_country_config
      for select to anon, authenticated using (active);
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'gnf_profiles' and policyname = 'gnf_profile_owner_read'
  ) then
    create policy gnf_profile_owner_read on public.gnf_profiles
      for select to authenticated using (user_id = (select auth.uid()));
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'gnf_profiles' and policyname = 'gnf_profile_owner_update'
  ) then
    create policy gnf_profile_owner_update on public.gnf_profiles
      for update to authenticated using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;
end;
$$;

create or replace function public.gnf_create_profile_after_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_country public.gnf_country_config%rowtype;
  v_country_code text := upper(btrim(coalesce(new.raw_user_meta_data ->> 'country_code', '')));
begin
  select * into v_country
  from public.gnf_country_config
  where country_code = v_country_code and active = true;
  if not found then
    raise exception 'Choose an active membership country';
  end if;

  insert into public.gnf_profiles (
    user_id, member_code, full_name, phone, country, country_code,
    currency_code, preferred_language, preferred_tier_id, referral_code
  ) values (
    new.id,
    'GNF-' || upper(substr(replace(new.id::text, '-', ''), 1, 10)),
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100),
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), 30), ''),
    v_country.country_name,
    v_country.country_code,
    v_country.currency_code,
    v_country.primary_language,
    null,
    'GNF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  );
  return new;
end;
$$;

revoke all on function public.gnf_create_profile_after_signup() from public, anon, authenticated;
do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'gnf_auth_user_created'
      and not tgisinternal
  ) then
    create trigger gnf_auth_user_created
      after insert on auth.users
      for each row execute function public.gnf_create_profile_after_signup();
  end if;
end;
$$;

commit;
