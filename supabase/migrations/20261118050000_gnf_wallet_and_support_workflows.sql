begin;

create table public.gnf_wallet_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  payment_method text not null check (length(btrim(payment_method)) between 2 and 80),
  payment_reference text not null check (length(btrim(payment_reference)) between 3 and 200),
  payment_date date not null check (payment_date <= current_date),
  status text not null default 'PENDING VERIFICATION' check (status in ('PENDING VERIFICATION', 'VERIFIED', 'REJECTED')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index gnf_wallet_deposits_user_created_idx
  on public.gnf_wallet_deposits(user_id, created_at desc);
create index gnf_wallet_deposits_status_created_idx
  on public.gnf_wallet_deposits(status, created_at desc);

alter table public.gnf_wallet_deposits enable row level security;
revoke all on public.gnf_wallet_deposits from anon, authenticated;
grant select, update on public.gnf_wallet_deposits to authenticated;
grant all on public.gnf_wallet_deposits to service_role;

create policy gnf_wallet_deposits_member_read
  on public.gnf_wallet_deposits for select to authenticated
  using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_wallet_deposits_admin_update
  on public.gnf_wallet_deposits for update to authenticated
  using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create or replace function public.submit_gnf_wallet_deposit(
  _amount numeric,
  _currency_code text,
  _payment_method text,
  _payment_reference text,
  _payment_date date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_country_code text;
  v_currency_code text;
  v_deposit_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if _amount is null or _amount <= 0 or _amount > 100000000 or _amount <> round(_amount, 2) then
    raise exception 'Invalid amount';
  end if;
  if _currency_code is null or _currency_code !~ '^[A-Z]{3}$' then raise exception 'Invalid currency'; end if;
  if length(btrim(coalesce(_payment_method, ''))) not between 2 and 80 then raise exception 'Invalid payment method'; end if;
  if length(btrim(coalesce(_payment_reference, ''))) not between 3 and 200 then raise exception 'Invalid payment reference'; end if;
  if _payment_date is null or _payment_date > current_date then raise exception 'Invalid payment date'; end if;

  select p.country_code, p.currency_code into v_country_code, v_currency_code
  from public.gnf_profiles p where p.user_id = v_user_id;
  if not found then raise exception 'Member profile not found'; end if;
  if _currency_code <> v_currency_code then raise exception 'Currency does not match member profile'; end if;
  if not exists (
    select 1 from public.gnf_payment_methods m
    where m.country_code = v_country_code
      and m.currency_code = v_currency_code
      and m.method_name = btrim(_payment_method)
      and m.active = true
  ) then raise exception 'Payment method is not active for this country'; end if;

  insert into public.gnf_wallet_deposits (
    user_id, amount, currency_code, payment_method, payment_reference, payment_date
  ) values (
    v_user_id, round(_amount, 2), v_currency_code, btrim(_payment_method), btrim(_payment_reference), _payment_date
  ) returning id into v_deposit_id;
  return v_deposit_id;
end;
$$;

create or replace function public.review_gnf_wallet_deposit(_deposit_id uuid, _approved boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deposit public.gnf_wallet_deposits%rowtype;
begin
  if not public.gnf_is_admin() then raise exception 'Administrator access required'; end if;
  if _approved is null then raise exception 'A review decision is required'; end if;

  select * into v_deposit from public.gnf_wallet_deposits
  where id = _deposit_id for update;
  if not found then raise exception 'Deposit not found'; end if;
  if v_deposit.status <> 'PENDING VERIFICATION' then raise exception 'Deposit has already been reviewed'; end if;

  update public.gnf_wallet_deposits
  set status = case when _approved then 'VERIFIED' else 'REJECTED' end,
      reviewed_by = auth.uid(), reviewed_at = now()
  where id = _deposit_id;
end;
$$;

revoke all on function public.submit_gnf_wallet_deposit(numeric, text, text, text, date) from public, anon;
revoke all on function public.review_gnf_wallet_deposit(uuid, boolean) from public, anon;
grant execute on function public.submit_gnf_wallet_deposit(numeric, text, text, text, date) to authenticated;
grant execute on function public.review_gnf_wallet_deposit(uuid, boolean) to authenticated;

drop trigger if exists gnf_wallet_deposit_audit on public.gnf_wallet_deposits;
create trigger gnf_wallet_deposit_audit after insert or update or delete on public.gnf_wallet_deposits
  for each row execute function public.gnf_audit_change();

create table public.gnf_public_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) between 2 and 100),
  email text not null check (length(btrim(email)) between 3 and 254),
  category text not null check (length(btrim(category)) between 1 and 80),
  message text not null check (length(btrim(message)) between 10 and 5000),
  status text not null default 'Open' check (status in ('Open', 'In progress', 'Resolved', 'Closed')),
  admin_response text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index gnf_public_inquiries_created_idx on public.gnf_public_inquiries(created_at desc);
alter table public.gnf_public_inquiries enable row level security;
revoke all on public.gnf_public_inquiries from anon, authenticated;
grant select, update on public.gnf_public_inquiries to authenticated;
grant all on public.gnf_public_inquiries to service_role;
create policy gnf_public_inquiries_admin_read
  on public.gnf_public_inquiries for select to authenticated using (public.gnf_is_admin());
create policy gnf_public_inquiries_admin_update
  on public.gnf_public_inquiries for update to authenticated
  using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create table public.gnf_public_inquiry_rate_limits (
  client_key text primary key check (client_key ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);
create index gnf_public_inquiry_rate_limits_window_idx
  on public.gnf_public_inquiry_rate_limits(window_started_at);
alter table public.gnf_public_inquiry_rate_limits enable row level security;
revoke all on public.gnf_public_inquiry_rate_limits from anon, authenticated, service_role;
grant all on public.gnf_public_inquiry_rate_limits to service_role;

create or replace function public.submit_gnf_public_inquiry(
  _client_key text,
  _full_name text,
  _email text,
  _category text,
  _message text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_count integer;
begin
  if _client_key is null or _client_key !~ '^[a-f0-9]{64}$' then raise exception 'Invalid request'; end if;
  if length(btrim(coalesce(_full_name, ''))) not between 2 and 100 then raise exception 'Invalid name'; end if;
  if length(btrim(coalesce(_email, ''))) not between 3 and 254
    or btrim(_email) !~* '^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email'; end if;
  if btrim(coalesce(_category, '')) not in ('Membership', 'Contributions', 'Payouts & cycle timing', 'Account access', 'Something else') then
    raise exception 'Invalid category';
  end if;
  if length(btrim(coalesce(_message, ''))) not between 10 and 5000 then raise exception 'Invalid message'; end if;

  delete from public.gnf_public_inquiry_rate_limits
  where window_started_at < now() - interval '30 days';

  insert into public.gnf_public_inquiry_rate_limits(client_key, window_started_at, request_count)
  values (_client_key, now(), 1)
  on conflict (client_key) do update set
    window_started_at = case
      when public.gnf_public_inquiry_rate_limits.window_started_at < now() - interval '1 hour' then now()
      else public.gnf_public_inquiry_rate_limits.window_started_at end,
    request_count = case
      when public.gnf_public_inquiry_rate_limits.window_started_at < now() - interval '1 hour' then 1
      else public.gnf_public_inquiry_rate_limits.request_count + 1 end
  returning request_count into v_request_count;

  if v_request_count > 3 then return false; end if;

  insert into public.gnf_public_inquiries(full_name, email, category, message)
  values (btrim(_full_name), lower(btrim(_email)), btrim(_category), btrim(_message));
  return true;
end;
$$;
revoke all on function public.submit_gnf_public_inquiry(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_gnf_public_inquiry(text, text, text, text, text) to service_role;

create or replace function public.gnf_record_referral_from_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_referrer_id uuid;
  v_referral_code text := upper(btrim(coalesce(new.raw_user_meta_data ->> 'referral_code', '')));
begin
  if v_referral_code = '' then return new; end if;
  select p.user_id into v_referrer_id
  from public.gnf_profiles p
  where p.referral_code = v_referral_code and p.user_id <> new.id;
  if found then
    insert into public.gnf_referrals(referrer_id, referred_id, referral_code, status)
    values (v_referrer_id, new.id, v_referral_code, 'Pending')
    on conflict (referred_id) do nothing;
  end if;
  return new;
end;
$$;
create trigger gnf_auth_user_referral after insert on auth.users
  for each row execute function public.gnf_record_referral_from_signup();

DO $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'gnf_wallet_deposits'
    ) then
    alter publication supabase_realtime add table public.gnf_wallet_deposits;
  end if;
end;
$$;

commit;
