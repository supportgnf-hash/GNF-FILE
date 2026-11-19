begin;

create or replace function public.gnf_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') in ('ADMIN', 'SUPER_ADMIN'), false);
$$;

create or replace function public.gnf_is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'SUPER_ADMIN', false);
$$;

create table public.gnf_country_config (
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

create table public.gnf_tiers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 100),
  group_size integer not null check (group_size between 2 and 100),
  weekly_amount numeric(12,2) check (weekly_amount is null or weekly_amount > 0),
  safety_deposit numeric(12,2) check (safety_deposit is null or safety_deposit >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  country_code text not null references public.gnf_country_config(country_code),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country_code, name),
  unique (id, country_code)
);

create table public.gnf_agreement_versions (
  id uuid primary key default gen_random_uuid(),
  country_code text not null references public.gnf_country_config(country_code),
  version text not null check (length(btrim(version)) between 1 and 40),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  content jsonb not null default '{}'::jsonb,
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  change_summary text not null default '',
  requires_reacceptance boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  effective_at timestamptz,
  published_at timestamptz,
  unique (country_code, version),
  unique (id, country_code)
);

create unique index gnf_one_published_agreement_per_country
  on public.gnf_agreement_versions(country_code) where status = 'published';

create table public.gnf_profiles (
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gnf_profiles_preferred_tier_country_fk
    foreign key (preferred_tier_id, country_code)
    references public.gnf_tiers(id, country_code)
    on delete set null (preferred_tier_id)
);

create table public.gnf_groups (
  id uuid primary key default gen_random_uuid(),
  group_code text not null unique check (length(btrim(group_code)) between 3 and 40),
  tier_id uuid not null references public.gnf_tiers(id),
  country_code text not null references public.gnf_country_config(country_code),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (tier_id, country_code) references public.gnf_tiers(id, country_code)
);

create table public.gnf_group_members (
  group_id uuid not null references public.gnf_groups(id) on delete cascade,
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  position integer not null check (position between 1 and 100),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id),
  unique (group_id, position)
);

create table public.gnf_contributions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  user_id uuid not null,
  cycle_label text not null check (length(btrim(cycle_label)) between 1 and 120),
  amount_due numeric(12,2) not null check (amount_due > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  due_at timestamptz,
  status text not null default 'Due' check (status in ('Due', 'Pending', 'Partially submitted', 'Submitted', 'Paid', 'Overdue', 'Cancelled')),
  created_at timestamptz not null default now(),
  foreign key (group_id, user_id) references public.gnf_group_members(group_id, user_id) on delete cascade
);

create table public.gnf_payment_methods (
  id uuid primary key default gen_random_uuid(),
  country_code text not null references public.gnf_country_config(country_code),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  method_name text not null check (length(btrim(method_name)) between 2 and 80),
  instructions text not null check (length(btrim(instructions)) between 10 and 4000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country_code, method_name)
);

create table public.gnf_payment_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  contribution_id uuid not null references public.gnf_contributions(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  payment_method text not null check (length(btrim(payment_method)) between 2 and 80),
  payment_reference text not null check (length(btrim(payment_reference)) between 3 and 200),
  payment_date date not null check (payment_date <= current_date),
  status text not null default 'PENDING VERIFICATION' check (status in ('PENDING VERIFICATION', 'VERIFIED', 'REJECTED')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now()
);

create index gnf_payment_submissions_contribution_idx
  on public.gnf_payment_submissions(contribution_id, status);

create table public.gnf_payouts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  recipient_id uuid not null,
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'Scheduled' check (status in ('Scheduled', 'Pending', 'Processing', 'Paid', 'Confirmed', 'On Hold')),
  scheduled_at timestamptz,
  transaction_reference text,
  created_at timestamptz not null default now(),
  foreign key (group_id, recipient_id) references public.gnf_group_members(group_id, user_id) on delete cascade,
  check (status not in ('Paid', 'Confirmed') or length(btrim(coalesce(transaction_reference, ''))) >= 3)
);

create table public.gnf_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  notification_type text not null default 'account',
  title text not null check (length(btrim(title)) between 1 and 160),
  body text not null check (length(body) <= 5000),
  href text not null default '/dashboard' check (href like '/%'),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table public.gnf_support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  category text not null check (length(btrim(category)) between 1 and 80),
  subject text not null check (length(btrim(subject)) between 3 and 160),
  message text not null check (length(btrim(message)) between 10 and 5000),
  status text not null default 'Open' check (status in ('Open', 'In progress', 'Resolved', 'Closed')),
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gnf_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  referred_id uuid not null unique references public.gnf_profiles(user_id) on delete cascade,
  referral_code text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Qualified', 'Expired')),
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_id)
);

create table public.gnf_safety_deposits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  user_id uuid not null,
  amount numeric(12,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'Due' check (status in ('Due', 'Pending Verification', 'Held', 'Refunded', 'Forfeited')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, user_id),
  foreign key (group_id, user_id) references public.gnf_group_members(group_id, user_id) on delete cascade
);

create table public.gnf_referral_discounts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  referral_id uuid references public.gnf_referrals(id) on delete set null,
  amount numeric(12,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'Available' check (status in ('Available', 'Applied', 'Expired', 'Cancelled')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.gnf_agreement_acceptances (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  account_identifier text not null default '',
  country_code text not null references public.gnf_country_config(country_code),
  agreement_version text not null,
  agreement_hash text not null check (agreement_hash ~ '^[a-f0-9]{64}$'),
  accepted_at timestamptz not null default now(),
  status text not null default 'Current' check (status in ('Current', 'Superseded', 'Withdrawn')),
  foreign key (country_code, agreement_version)
    references public.gnf_agreement_versions(country_code, version)
);

create table public.gnf_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  record_type text not null,
  record_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index gnf_audit_log_created_idx on public.gnf_audit_log(created_at desc);

create table public.gnf_translation_quotas (
  client_key text primary key check (client_key ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);

create or replace function public.gnf_is_group_member(_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.gnf_group_members m
    where m.group_id = _group_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.gnf_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger gnf_country_touch before update on public.gnf_country_config
for each row execute function public.gnf_touch_updated_at();
create trigger gnf_tier_touch before update on public.gnf_tiers
for each row execute function public.gnf_touch_updated_at();
create trigger gnf_profile_touch before update on public.gnf_profiles
for each row execute function public.gnf_touch_updated_at();
create trigger gnf_payment_method_touch before update on public.gnf_payment_methods
for each row execute function public.gnf_touch_updated_at();
create trigger gnf_support_touch before update on public.gnf_support_tickets
for each row execute function public.gnf_touch_updated_at();
create trigger gnf_deposit_touch before update on public.gnf_safety_deposits
for each row execute function public.gnf_touch_updated_at();

create or replace function public.gnf_create_user_records()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_country_code text := upper(coalesce(new.raw_user_meta_data ->> 'country_code', ''));
  v_country public.gnf_country_config%rowtype;
  v_tier_id uuid;
  v_agreement_id uuid;
  v_agreement_version text;
  v_agreement_hash text;
begin
  select * into v_country from public.gnf_country_config
    where country_code = v_country_code and active = true;
  if not found then
    select * into v_country from public.gnf_country_config
      where active = true order by country_code limit 1;
  end if;
  if not found then
    raise exception 'Membership registration is not open in any country';
  end if;

  if coalesce(new.raw_user_meta_data ->> 'preferred_tier_id', '') ~* '^[0-9a-f-]{36}$' then
    select t.id into v_tier_id from public.gnf_tiers t
      where t.id = (new.raw_user_meta_data ->> 'preferred_tier_id')::uuid
        and t.country_code = v_country.country_code and t.active = true;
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
    v_tier_id,
    'GNF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  );

  if lower(coalesce(new.raw_user_meta_data ->> 'agreement_accepted', 'false')) = 'true' then
    begin
      v_agreement_id := (new.raw_user_meta_data ->> 'agreement_version_id')::uuid;
    exception when invalid_text_representation then
      v_agreement_id := null;
    end;
    if v_agreement_id is not null then
      select a.version, a.content_hash into v_agreement_version, v_agreement_hash
      from public.gnf_agreement_versions a
      where a.id = v_agreement_id
        and a.country_code = v_country.country_code
        and a.status = 'published';
      if found then
        insert into public.gnf_agreement_acceptances (
          member_id, account_identifier, country_code, agreement_version, agreement_hash
        ) values (
          new.id, coalesce(new.email, ''), v_country.country_code, v_agreement_version, v_agreement_hash
        );
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger gnf_auth_user_created
  after insert on auth.users
  for each row execute function public.gnf_create_user_records();

create or replace function public.gnf_validate_group_membership()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_size integer;
begin
  select t.group_size into v_size
  from public.gnf_groups g join public.gnf_tiers t on t.id = g.tier_id
  where g.id = new.group_id;
  if v_size is null or new.position > v_size then
    raise exception 'Member position exceeds the group tier size';
  end if;
  return new;
end;
$$;
create trigger gnf_validate_group_membership_before_write
  before insert or update on public.gnf_group_members
  for each row execute function public.gnf_validate_group_membership();

create or replace function public.gnf_set_contribution_currency()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select t.currency_code into new.currency_code
  from public.gnf_groups g join public.gnf_tiers t on t.id = g.tier_id
  where g.id = new.group_id;
  if new.currency_code is null then raise exception 'Group tier is unavailable'; end if;
  return new;
end;
$$;
create trigger gnf_contribution_currency_before_write
  before insert or update of group_id on public.gnf_contributions
  for each row execute function public.gnf_set_contribution_currency();

create or replace function public.gnf_set_payout_currency()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select t.currency_code into new.currency_code
  from public.gnf_groups g join public.gnf_tiers t on t.id = g.tier_id
  where g.id = new.group_id;
  if new.currency_code is null then raise exception 'Group tier is unavailable'; end if;
  if new.status in ('Paid', 'Confirmed') then
    if length(btrim(coalesce(new.transaction_reference, ''))) < 3 then
      raise exception 'A transaction reference is required';
    end if;
    if not exists (
      select 1
      from public.gnf_contributions c
      join public.gnf_payment_submissions p on p.contribution_id = c.id
      where c.group_id = new.group_id and p.status = 'VERIFIED'
      group by c.group_id
      having sum(p.amount) >= new.amount
    ) then
      raise exception 'insufficient verified group contributions';
    end if;
  end if;
  return new;
end;
$$;
create trigger gnf_payout_guard_before_write
  before insert or update on public.gnf_payouts
  for each row execute function public.gnf_set_payout_currency();

create or replace function public.gnf_set_deposit_currency()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select t.currency_code into new.currency_code
  from public.gnf_groups g join public.gnf_tiers t on t.id = g.tier_id
  where g.id = new.group_id;
  if new.currency_code is null then raise exception 'Group tier is unavailable'; end if;
  return new;
end;
$$;
create trigger gnf_deposit_currency_before_write
  before insert or update of group_id on public.gnf_safety_deposits
  for each row execute function public.gnf_set_deposit_currency();

create or replace function public.submit_gnf_payment(
  _contribution_id uuid,
  _amount numeric,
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
  v_contribution public.gnf_contributions%rowtype;
  v_country_code text;
  v_currency_code text;
  v_remaining numeric(12,2);
  v_submission_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if _amount is null or _amount <= 0 or _amount > 100000000 then raise exception 'Invalid amount'; end if;
  if length(btrim(coalesce(_payment_method, ''))) not between 2 and 80 then raise exception 'Invalid payment method'; end if;
  if length(btrim(coalesce(_payment_reference, ''))) not between 3 and 200 then raise exception 'Invalid payment reference'; end if;
  if _payment_date is null or _payment_date > current_date then raise exception 'Invalid payment date'; end if;

  select * into v_contribution from public.gnf_contributions c
  where c.id = _contribution_id and c.user_id = v_user_id for update;
  if not found then raise exception 'Contribution not found'; end if;

  select g.country_code, t.currency_code into v_country_code, v_currency_code
  from public.gnf_groups g join public.gnf_tiers t on t.id = g.tier_id
  where g.id = v_contribution.group_id;

  if not exists (
    select 1 from public.gnf_payment_methods m
    where m.country_code = v_country_code and m.currency_code = v_contribution.currency_code
      and m.method_name = btrim(_payment_method) and m.active = true
  ) then raise exception 'Payment method is not active for this country'; end if;

  select v_contribution.amount_due - coalesce(sum(p.amount), 0) into v_remaining
  from public.gnf_payment_submissions p
  where p.contribution_id = _contribution_id and p.status <> 'REJECTED';
  if _amount > greatest(v_remaining, 0) then raise exception 'Amount exceeds remaining contribution'; end if;

  insert into public.gnf_payment_submissions (
    user_id, contribution_id, amount, currency_code, payment_method,
    payment_reference, payment_date
  ) values (
    v_user_id, _contribution_id, round(_amount, 2), v_contribution.currency_code,
    btrim(_payment_method), btrim(_payment_reference), _payment_date
  ) returning id into v_submission_id;
  return v_submission_id;
end;
$$;

create or replace function public.publish_gnf_agreement(
  p_agreement_id uuid,
  p_legal_review_complete boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agreement public.gnf_agreement_versions%rowtype;
begin
  if not public.gnf_is_super_admin() then raise exception 'Super administrator access required'; end if;
  if p_legal_review_complete is distinct from true then raise exception 'Legal review confirmation required'; end if;
  select * into v_agreement from public.gnf_agreement_versions
    where id = p_agreement_id and status = 'draft' for update;
  if not found then raise exception 'Draft agreement not found'; end if;
  if coalesce((v_agreement.content ->> 'legal_review_complete')::boolean, false) is not true then
    raise exception 'Agreement must be marked as legally reviewed';
  end if;
  if jsonb_typeof(v_agreement.content -> 'sections') <> 'array'
     or jsonb_array_length(v_agreement.content -> 'sections') <> 9 then
    raise exception 'Agreement must contain all required sections';
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_agreement.content -> 'sections') s
    where length(btrim(coalesce(s ->> 'title', ''))) = 0
       or length(btrim(coalesce(s ->> 'content', ''))) = 0
  ) then raise exception 'All agreement sections must be complete'; end if;

  update public.gnf_agreement_versions set status = 'archived'
    where country_code = v_agreement.country_code and status = 'published';
  update public.gnf_agreement_versions set status = 'published',
    effective_at = now(), published_at = now()
    where id = p_agreement_id;
end;
$$;

create or replace function public.consume_gnf_translation_quota(_client_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if _client_key !~ '^[a-f0-9]{64}$' then return null; end if;
  insert into public.gnf_translation_quotas(client_key, window_started_at, request_count)
    values (_client_key, now(), 1)
  on conflict (client_key) do update set
    window_started_at = case
      when public.gnf_translation_quotas.window_started_at < now() - interval '1 hour' then now()
      else public.gnf_translation_quotas.window_started_at end,
    request_count = case
      when public.gnf_translation_quotas.window_started_at < now() - interval '1 hour' then 1
      else public.gnf_translation_quotas.request_count + 1 end
  returning request_count into v_count;
  return v_count <= 20;
end;
$$;

create or replace function public.gnf_audit_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record jsonb;
  v_record_id uuid;
  v_actor_id uuid;
begin
  v_record := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_record_id := coalesce(nullif(v_record ->> 'id', '')::uuid, nullif(v_record ->> 'group_id', '')::uuid);
  v_actor_id := auth.uid();
  insert into public.gnf_audit_log(actor_id, record_type, record_id, action, details)
  values (v_actor_id, tg_table_name, v_record_id, lower(tg_op), jsonb_build_object('operation', tg_op));
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger gnf_payment_audit after insert or update or delete on public.gnf_payment_submissions
  for each row execute function public.gnf_audit_change();
create trigger gnf_payout_audit after insert or update or delete on public.gnf_payouts
  for each row execute function public.gnf_audit_change();
create trigger gnf_group_audit after insert or update or delete on public.gnf_groups
  for each row execute function public.gnf_audit_change();
create trigger gnf_membership_audit after insert or update or delete on public.gnf_group_members
  for each row execute function public.gnf_audit_change();
create trigger gnf_agreement_audit after insert or update or delete on public.gnf_agreement_versions
  for each row execute function public.gnf_audit_change();

alter table public.gnf_country_config enable row level security;
alter table public.gnf_tiers enable row level security;
alter table public.gnf_agreement_versions enable row level security;
alter table public.gnf_profiles enable row level security;
alter table public.gnf_groups enable row level security;
alter table public.gnf_group_members enable row level security;
alter table public.gnf_contributions enable row level security;
alter table public.gnf_payment_methods enable row level security;
alter table public.gnf_payment_submissions enable row level security;
alter table public.gnf_payouts enable row level security;
alter table public.gnf_notifications enable row level security;
alter table public.gnf_support_tickets enable row level security;
alter table public.gnf_referrals enable row level security;
alter table public.gnf_safety_deposits enable row level security;
alter table public.gnf_referral_discounts enable row level security;
alter table public.gnf_agreement_acceptances enable row level security;
alter table public.gnf_audit_log enable row level security;
alter table public.gnf_translation_quotas enable row level security;

revoke all on public.gnf_translation_quotas from anon, authenticated;
revoke all on public.gnf_audit_log from anon, authenticated;
grant select on public.gnf_country_config, public.gnf_tiers, public.gnf_agreement_versions, public.gnf_payment_methods to anon, authenticated;
grant select on public.gnf_profiles to authenticated;
grant update (full_name, phone, preferred_tier_id) on public.gnf_profiles to authenticated;
grant update (read_at) on public.gnf_notifications to authenticated;
grant select, insert, update, delete on public.gnf_country_config, public.gnf_tiers,
  public.gnf_agreement_versions, public.gnf_groups, public.gnf_group_members,
  public.gnf_contributions, public.gnf_payment_methods, public.gnf_payment_submissions,
  public.gnf_payouts, public.gnf_support_tickets, public.gnf_referrals,
  public.gnf_safety_deposits, public.gnf_referral_discounts,
  public.gnf_agreement_acceptances to authenticated;
grant select on public.gnf_audit_log to authenticated;
grant all on public.gnf_country_config, public.gnf_tiers, public.gnf_agreement_versions,
  public.gnf_profiles, public.gnf_groups, public.gnf_group_members, public.gnf_contributions,
  public.gnf_payment_methods, public.gnf_payment_submissions, public.gnf_payouts,
  public.gnf_notifications, public.gnf_support_tickets, public.gnf_referrals,
  public.gnf_safety_deposits, public.gnf_referral_discounts,
  public.gnf_agreement_acceptances, public.gnf_audit_log, public.gnf_translation_quotas
  to service_role;
grant usage on schema public to anon, authenticated, service_role;
grant execute on function public.gnf_is_admin() to anon, authenticated;
grant execute on function public.gnf_is_super_admin() to anon, authenticated;
grant execute on function public.gnf_is_group_member(uuid) to authenticated;
grant execute on function public.submit_gnf_payment(uuid, numeric, text, text, date) to authenticated;
grant execute on function public.publish_gnf_agreement(uuid, boolean) to authenticated;
grant execute on function public.consume_gnf_translation_quota(text) to anon, authenticated;

create policy gnf_country_public_read on public.gnf_country_config for select to anon, authenticated using (active or public.gnf_is_admin());
create policy gnf_country_super_admin_write on public.gnf_country_config for all to authenticated using (public.gnf_is_super_admin()) with check (public.gnf_is_super_admin());

create policy gnf_tiers_public_read on public.gnf_tiers for select to anon, authenticated using (active or public.gnf_is_admin());
create policy gnf_tiers_admin_write on public.gnf_tiers for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_agreements_public_read on public.gnf_agreement_versions for select to anon, authenticated using (status = 'published' or public.gnf_is_admin());
create policy gnf_agreements_super_admin_write on public.gnf_agreement_versions for all to authenticated using (public.gnf_is_super_admin()) with check (public.gnf_is_super_admin());

create policy gnf_profiles_read on public.gnf_profiles for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_profiles_update on public.gnf_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy gnf_groups_member_read on public.gnf_groups for select to authenticated using (public.gnf_is_admin() or public.gnf_is_group_member(id));
create policy gnf_groups_admin_write on public.gnf_groups for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_group_members_read on public.gnf_group_members for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_group_members_admin_write on public.gnf_group_members for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_contributions_member_read on public.gnf_contributions for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_contributions_admin_write on public.gnf_contributions for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_payment_methods_country_read on public.gnf_payment_methods for select to anon, authenticated using (
  active and exists (select 1 from public.gnf_country_config c where c.country_code = gnf_payment_methods.country_code and c.active)
  or public.gnf_is_admin()
);
create policy gnf_payment_methods_admin_write on public.gnf_payment_methods for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_payment_submissions_member_read on public.gnf_payment_submissions for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_payment_submissions_admin_update on public.gnf_payment_submissions for update to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_payouts_member_read on public.gnf_payouts for select to authenticated using (recipient_id = auth.uid() or public.gnf_is_admin());
create policy gnf_payouts_admin_write on public.gnf_payouts for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_notifications_member_read on public.gnf_notifications for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_notifications_member_update on public.gnf_notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy gnf_support_member_read on public.gnf_support_tickets for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_support_member_insert on public.gnf_support_tickets for insert to authenticated with check (user_id = auth.uid());
create policy gnf_support_admin_update on public.gnf_support_tickets for update to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_referrals_member_read on public.gnf_referrals for select to authenticated using (referrer_id = auth.uid() or public.gnf_is_admin());
create policy gnf_referrals_admin_write on public.gnf_referrals for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_deposits_member_read on public.gnf_safety_deposits for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_deposits_admin_write on public.gnf_safety_deposits for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_discounts_member_read on public.gnf_referral_discounts for select to authenticated using (member_id = auth.uid() or public.gnf_is_admin());
create policy gnf_discounts_admin_write on public.gnf_referral_discounts for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_acceptances_member_read on public.gnf_agreement_acceptances for select to authenticated using (member_id = auth.uid() or public.gnf_is_admin());
create policy gnf_audit_admin_read on public.gnf_audit_log for select to authenticated using (public.gnf_is_admin());

do $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.gnf_notifications';
  end if;
end;
$$;

insert into public.gnf_country_config (
  country_code, country_name, currency_code, currency_symbol,
  primary_language, secondary_languages, time_zone, active
) values (
  'NL', 'Netherlands', 'EUR', '€', 'Dutch', array['English'], 'Europe/Amsterdam', true
);

commit;
