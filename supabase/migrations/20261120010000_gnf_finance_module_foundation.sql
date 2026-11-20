begin;

alter table public.gnf_profiles
  add column if not exists date_of_birth date,
  add column if not exists residential_address text,
  add column if not exists state_or_region text,
  add column if not exists occupation text,
  add column if not exists next_of_kin jsonb not null default '{}'::jsonb,
  add column if not exists emergency_contact jsonb not null default '{}'::jsonb,
  add column if not exists profile_visibility text not null default 'MEMBERS_ONLY'
    check (profile_visibility in ('PUBLIC', 'MEMBERS_ONLY', 'VERIFIED_MEMBERS_ONLY', 'PRIVATE'));

grant update (date_of_birth, residential_address, state_or_region, occupation, next_of_kin, emergency_contact, profile_visibility)
  on public.gnf_profiles to authenticated;

alter table public.gnf_referrals
  add column if not exists verification_status text not null default 'PENDING'
    check (verification_status in ('PENDING', 'VERIFIED', 'REJECTED', 'NEEDS_REVIEW')),
  add column if not exists fraud_status text not null default 'UNREVIEWED'
    check (fraud_status in ('UNREVIEWED', 'CLEAR', 'FLAGGED', 'CONFIRMED')),
  add column if not exists fraud_score smallint not null default 0 check (fraud_score between 0 and 100),
  add column if not exists verified_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_note text;

create index gnf_referrals_verified_referrer_idx
  on public.gnf_referrals(referrer_id, verified_at desc)
  where verification_status = 'VERIFIED' and fraud_status = 'CLEAR';

create table public.gnf_member_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  verification_type text not null check (verification_type in ('PHONE', 'HEADSHOT', 'GOVERNMENT_ID', 'SELFIE')),
  status text not null default 'PENDING' check (status in ('PENDING', 'IN REVIEW', 'APPROVED', 'REJECTED', 'MORE INFO REQUIRED', 'EXPIRED')),
  review_note text,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, verification_type)
);
create index gnf_member_verifications_queue_idx
  on public.gnf_member_verifications(status, submitted_at desc);
create index gnf_member_verifications_user_idx
  on public.gnf_member_verifications(user_id, verification_type);

create table public.gnf_fraud_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  referral_id uuid references public.gnf_referrals(id) on delete set null,
  flag_type text not null check (length(btrim(flag_type)) between 2 and 80),
  severity text not null default 'MEDIUM' check (severity in ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status text not null default 'OPEN' check (status in ('OPEN', 'REVIEWING', 'CLEARED', 'CONFIRMED')),
  risk_score smallint not null default 0 check (risk_score between 0 and 100),
  details jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index gnf_fraud_flags_open_idx on public.gnf_fraud_flags(status, created_at desc);
create index gnf_fraud_flags_user_idx on public.gnf_fraud_flags(user_id, status);

create table public.gnf_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  transaction_type text not null check (transaction_type in ('MANUAL_DEPOSIT', 'CRYPTO_DEPOSIT', 'LOAN_DISBURSEMENT', 'LOAN_REPAYMENT', 'SAVINGS_TRANSFER', 'SAVINGS_WITHDRAWAL', 'INVESTMENT', 'INVESTMENT_RETURN', 'WITHDRAWAL', 'REFUND', 'ADJUSTMENT')),
  direction text not null check (direction in ('CREDIT', 'DEBIT')),
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  source_type text not null check (length(btrim(source_type)) between 2 and 50),
  source_id uuid not null,
  transaction_reference text,
  status text not null default 'POSTED' check (status in ('POSTED', 'REVERSED')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source_type, source_id)
);
create index gnf_wallet_ledger_member_created_idx
  on public.gnf_wallet_ledger(user_id, created_at desc);
create index gnf_wallet_ledger_source_idx
  on public.gnf_wallet_ledger(source_type, source_id);

create table public.gnf_wallet_withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  payout_method text not null check (length(btrim(payout_method)) between 2 and 80),
  destination_reference text not null check (length(btrim(destination_reference)) between 3 and 200),
  status text not null default 'PENDING REVIEW' check (status in ('PENDING REVIEW', 'APPROVED', 'REJECTED', 'PAID', 'CANCELLED')),
  transaction_reference text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gnf_wallet_withdrawals_queue_idx
  on public.gnf_wallet_withdrawals(status, created_at desc);
create index gnf_wallet_withdrawals_member_idx
  on public.gnf_wallet_withdrawals(user_id, created_at desc);

create table public.gnf_crypto_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  chain text not null check (chain in ('BITCOIN', 'ETHEREUM', 'BSC', 'POLYGON', 'SOLANA', 'TRON')),
  asset text not null check (asset ~ '^[A-Z0-9]{2,12}$'),
  wallet_address text not null check (length(btrim(wallet_address)) between 20 and 200),
  transaction_hash text not null check (length(btrim(transaction_hash)) between 20 and 200),
  amount numeric(24,8) not null check (amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  confirmations integer not null default 0 check (confirmations >= 0),
  required_confirmations integer not null check (required_confirmations > 0),
  status text not null default 'PENDING CONFIRMATION' check (status in ('PENDING CONFIRMATION', 'CONFIRMING', 'CONFIRMED', 'CREDITED', 'REJECTED', 'FROZEN')),
  admin_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  credited_at timestamptz,
  created_at timestamptz not null default now(),
  unique (chain, transaction_hash)
);
create index gnf_crypto_deposits_queue_idx
  on public.gnf_crypto_deposits(status, created_at desc);
create index gnf_crypto_deposits_user_idx
  on public.gnf_crypto_deposits(user_id, created_at desc);

create table public.gnf_loan_program_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  program_active boolean not null default false,
  minimum_active_days integer not null default 90 check (minimum_active_days >= 0),
  minimum_verified_referrals integer not null default 5 check (minimum_verified_referrals >= 0),
  minimum_profile_completion integer not null default 90 check (minimum_profile_completion between 0 and 100),
  minimum_trust_score integer not null default 70 check (minimum_trust_score between 0 and 100),
  minimum_savings_balance numeric(12,2),
  maximum_savings_multiple numeric(8,2),
  maximum_loan_amount numeric(12,2),
  annual_interest_rate numeric(7,4),
  minimum_repayment_periods integer,
  maximum_repayment_periods integer,
  allowed_frequencies text[] not null default array['WEEKLY', 'BIWEEKLY', 'MONTHLY']::text[],
  terms_version text,
  terms_content text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (minimum_repayment_periods is null or minimum_repayment_periods > 0),
  check (maximum_repayment_periods is null or minimum_repayment_periods is null or maximum_repayment_periods >= minimum_repayment_periods),
  check (maximum_loan_amount is null or maximum_loan_amount > 0),
  check (annual_interest_rate is null or annual_interest_rate >= 0),
  check (minimum_savings_balance is null or minimum_savings_balance >= 0),
  check (maximum_savings_multiple is null or maximum_savings_multiple > 0)
);
insert into public.gnf_loan_program_settings(singleton) values (true) on conflict (singleton) do nothing;

create table public.gnf_loan_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  requested_amount numeric(12,2) not null check (requested_amount > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  repayment_frequency text not null check (repayment_frequency in ('WEEKLY', 'BIWEEKLY', 'MONTHLY')),
  repayment_periods integer not null check (repayment_periods > 0),
  status text not null default 'PENDING REVIEW' check (status in ('PENDING REVIEW', 'APPROVED', 'REJECTED', 'NEEDS INFO', 'ON HOLD', 'CANCELLED')),
  eligibility_score smallint check (eligibility_score between 0 and 100),
  risk_level text check (risk_level in ('LOW', 'MEDIUM', 'HIGH')),
  eligibility_snapshot jsonb not null default '{}'::jsonb,
  accepted_terms_version text not null,
  accepted_terms_at timestamptz not null,
  review_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index gnf_one_pending_loan_application_per_member_idx
  on public.gnf_loan_applications(user_id) where status = 'PENDING REVIEW';
create index gnf_loan_applications_queue_idx
  on public.gnf_loan_applications(status, created_at desc);
create index gnf_loan_applications_member_idx
  on public.gnf_loan_applications(user_id, created_at desc);

create table public.gnf_loans (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.gnf_loan_applications(id) on delete restrict,
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  principal_amount numeric(12,2) not null check (principal_amount > 0),
  annual_interest_rate numeric(7,4) not null check (annual_interest_rate >= 0),
  total_repayable numeric(12,2) not null check (total_repayable >= principal_amount),
  amount_repaid numeric(12,2) not null default 0 check (amount_repaid >= 0),
  remaining_balance numeric(12,2) not null check (remaining_balance >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  repayment_frequency text not null check (repayment_frequency in ('WEEKLY', 'BIWEEKLY', 'MONTHLY')),
  repayment_periods integer not null check (repayment_periods > 0),
  status text not null default 'APPROVED' check (status in ('APPROVED', 'ACTIVE', 'PARTIALLY REPAID', 'FULLY REPAID', 'OVERDUE', 'DEFAULTED', 'SUSPENDED')),
  disbursement_method text check (disbursement_method in ('WALLET', 'BANK TRANSFER', 'MANUAL')),
  disbursement_reference text,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  disbursed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index gnf_one_active_loan_per_member_idx
  on public.gnf_loans(user_id) where status in ('APPROVED', 'ACTIVE', 'PARTIALLY REPAID', 'OVERDUE', 'DEFAULTED');
create index gnf_loans_portfolio_idx on public.gnf_loans(status, created_at desc);
create index gnf_loans_member_idx on public.gnf_loans(user_id, created_at desc);

create table public.gnf_loan_repayments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.gnf_loans(id) on delete cascade,
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  installment_number integer not null check (installment_number > 0),
  amount_due numeric(12,2) not null check (amount_due > 0),
  amount_paid numeric(12,2) not null default 0 check (amount_paid >= 0),
  due_date date not null,
  paid_at timestamptz,
  status text not null default 'SCHEDULED' check (status in ('SCHEDULED', 'PENDING REVIEW', 'PARTIALLY PAID', 'PAID', 'OVERDUE', 'DEFAULTED', 'CANCELLED')),
  payment_method text check (payment_method in ('WALLET', 'BANK TRANSFER', 'MANUAL')),
  payment_reference text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  unique (loan_id, installment_number)
);
create index gnf_loan_repayments_due_idx on public.gnf_loan_repayments(status, due_date);
create index gnf_loan_repayments_member_idx on public.gnf_loan_repayments(user_id, due_date desc);

create table public.gnf_savings_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 100),
  savings_type text not null check (savings_type in ('DAILY', 'WEEKLY', 'MONTHLY', 'FIXED', 'EMERGENCY', 'COOPERATIVE')),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  minimum_amount numeric(12,2) check (minimum_amount is null or minimum_amount > 0),
  maximum_amount numeric(12,2) check (maximum_amount is null or maximum_amount > 0),
  target_allowed boolean not null default true,
  withdrawal_policy text not null default 'ADMIN_APPROVAL' check (withdrawal_policy in ('FLEXIBLE', 'MATURITY_ONLY', 'ADMIN_APPROVAL')),
  active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (maximum_amount is null or minimum_amount is null or maximum_amount >= minimum_amount)
);

create table public.gnf_savings_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  plan_id uuid not null references public.gnf_savings_plans(id) on delete restrict,
  target_amount numeric(12,2) check (target_amount is null or target_amount > 0),
  balance numeric(12,2) not null default 0 check (balance >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'PAUSED', 'MATURED', 'CLOSED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gnf_savings_accounts_member_idx on public.gnf_savings_accounts(user_id, created_at desc);

create table public.gnf_savings_transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.gnf_savings_accounts(id) on delete cascade,
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  transaction_type text not null check (transaction_type in ('CONTRIBUTION', 'WITHDRAWAL', 'INTEREST', 'ADJUSTMENT')),
  status text not null default 'PENDING REVIEW' check (status in ('PENDING REVIEW', 'POSTED', 'REJECTED', 'REVERSED')),
  transaction_reference text,
  created_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index gnf_savings_transactions_account_idx on public.gnf_savings_transactions(account_id, created_at desc);

create table public.gnf_investment_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 100),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  minimum_principal numeric(12,2) check (minimum_principal is null or minimum_principal > 0),
  maximum_principal numeric(12,2) check (maximum_principal is null or maximum_principal > 0),
  expected_return_percent numeric(7,4),
  term_days integer,
  terms_version text,
  terms_content text,
  active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not active or (expected_return_percent is not null and expected_return_percent >= 0 and term_days is not null and term_days > 0)),
  check (maximum_principal is null or minimum_principal is null or maximum_principal >= minimum_principal)
);

create table public.gnf_investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  plan_id uuid not null references public.gnf_investment_plans(id) on delete restrict,
  principal_amount numeric(12,2) not null check (principal_amount > 0),
  expected_return numeric(12,2) not null default 0 check (expected_return >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  started_at timestamptz,
  maturity_at timestamptz,
  status text not null default 'PENDING' check (status in ('PENDING', 'ACTIVE', 'MATURED', 'CANCELLED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gnf_investments_member_idx on public.gnf_investments(user_id, created_at desc);

create table public.gnf_loan_reminder_log (
  id uuid primary key default gen_random_uuid(),
  repayment_id uuid not null references public.gnf_loan_repayments(id) on delete cascade,
  user_id uuid not null references public.gnf_profiles(user_id) on delete cascade,
  reminder_type text not null check (reminder_type in ('7_DAY', '3_DAY', '1_DAY', 'DUE_DATE', '1_DAY_OVERDUE', '7_DAY_OVERDUE', '30_DAY_DEFAULT')),
  sent_at timestamptz not null default now(),
  unique (repayment_id, reminder_type)
);

create index gnf_member_verifications_cleanup_idx on public.gnf_member_verifications(status, expires_at);

alter table public.gnf_member_verifications enable row level security;
alter table public.gnf_fraud_flags enable row level security;
alter table public.gnf_wallet_ledger enable row level security;
alter table public.gnf_wallet_withdrawals enable row level security;
alter table public.gnf_crypto_deposits enable row level security;
alter table public.gnf_loan_program_settings enable row level security;
alter table public.gnf_loan_applications enable row level security;
alter table public.gnf_loans enable row level security;
alter table public.gnf_loan_repayments enable row level security;
alter table public.gnf_savings_plans enable row level security;
alter table public.gnf_savings_accounts enable row level security;
alter table public.gnf_savings_transactions enable row level security;
alter table public.gnf_investment_plans enable row level security;
alter table public.gnf_investments enable row level security;
alter table public.gnf_loan_reminder_log enable row level security;

revoke all on public.gnf_member_verifications, public.gnf_fraud_flags, public.gnf_wallet_ledger,
  public.gnf_wallet_withdrawals, public.gnf_crypto_deposits, public.gnf_loan_program_settings,
  public.gnf_loan_applications, public.gnf_loans, public.gnf_loan_repayments,
  public.gnf_savings_plans, public.gnf_savings_accounts, public.gnf_savings_transactions,
  public.gnf_investment_plans, public.gnf_investments, public.gnf_loan_reminder_log
  from anon, authenticated;

grant select, insert, update, delete on public.gnf_member_verifications, public.gnf_fraud_flags,
  public.gnf_wallet_ledger, public.gnf_wallet_withdrawals, public.gnf_crypto_deposits,
  public.gnf_loan_program_settings, public.gnf_loan_applications, public.gnf_loans,
  public.gnf_loan_repayments, public.gnf_savings_plans, public.gnf_savings_accounts,
  public.gnf_savings_transactions, public.gnf_investment_plans, public.gnf_investments,
  public.gnf_loan_reminder_log to authenticated;
grant all on public.gnf_member_verifications, public.gnf_fraud_flags, public.gnf_wallet_ledger,
  public.gnf_wallet_withdrawals, public.gnf_crypto_deposits, public.gnf_loan_program_settings,
  public.gnf_loan_applications, public.gnf_loans, public.gnf_loan_repayments,
  public.gnf_savings_plans, public.gnf_savings_accounts, public.gnf_savings_transactions,
  public.gnf_investment_plans, public.gnf_investments, public.gnf_loan_reminder_log to service_role;

grant update (date_of_birth, residential_address, state_or_region, occupation, next_of_kin, emergency_contact, profile_visibility)
  on public.gnf_profiles to authenticated;

create policy gnf_member_verifications_read on public.gnf_member_verifications
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_member_verifications_admin_write on public.gnf_member_verifications
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_fraud_flags_admin_access on public.gnf_fraud_flags
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_wallet_ledger_member_read on public.gnf_wallet_ledger
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_wallet_ledger_admin_write on public.gnf_wallet_ledger
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_wallet_withdrawals_member_read on public.gnf_wallet_withdrawals
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_wallet_withdrawals_admin_write on public.gnf_wallet_withdrawals
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_crypto_deposits_member_read on public.gnf_crypto_deposits
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_crypto_deposits_member_submit on public.gnf_crypto_deposits
  for insert to authenticated with check (user_id = auth.uid() and status = 'PENDING CONFIRMATION' and confirmations = 0);
create policy gnf_crypto_deposits_admin_write on public.gnf_crypto_deposits
  for update to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_loan_program_settings_read on public.gnf_loan_program_settings
  for select to authenticated using (program_active or public.gnf_is_admin());
create policy gnf_loan_program_settings_admin_write on public.gnf_loan_program_settings
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_loan_applications_member_read on public.gnf_loan_applications
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_loan_applications_admin_write on public.gnf_loan_applications
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_loans_member_read on public.gnf_loans
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_loans_admin_write on public.gnf_loans
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_loan_repayments_member_read on public.gnf_loan_repayments
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_loan_repayments_admin_write on public.gnf_loan_repayments
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_savings_plans_read on public.gnf_savings_plans
  for select to authenticated using (active or public.gnf_is_admin());
create policy gnf_savings_plans_admin_write on public.gnf_savings_plans
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_savings_accounts_member_read on public.gnf_savings_accounts
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_savings_accounts_admin_write on public.gnf_savings_accounts
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_savings_transactions_member_read on public.gnf_savings_transactions
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_savings_transactions_admin_write on public.gnf_savings_transactions
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_investment_plans_read on public.gnf_investment_plans
  for select to authenticated using (active or public.gnf_is_admin());
create policy gnf_investment_plans_admin_write on public.gnf_investment_plans
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_investments_member_read on public.gnf_investments
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_investments_admin_write on public.gnf_investments
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create policy gnf_loan_reminder_log_member_read on public.gnf_loan_reminder_log
  for select to authenticated using (user_id = auth.uid() or public.gnf_is_admin());
create policy gnf_loan_reminder_log_admin_write on public.gnf_loan_reminder_log
  for all to authenticated using (public.gnf_is_admin()) with check (public.gnf_is_admin());

create or replace function public.gnf_wallet_balance(_currency_code text default null)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_balance numeric(12,2);
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select coalesce(sum(case when l.direction = 'CREDIT' then l.amount else -l.amount end), 0)
    into v_balance
  from public.gnf_wallet_ledger l
  where l.user_id = v_user_id
    and l.status = 'POSTED'
    and (_currency_code is null or l.currency_code = _currency_code);
  return v_balance;
end;
$$;
revoke all on function public.gnf_wallet_balance(text) from public, anon;
grant execute on function public.gnf_wallet_balance(text) to authenticated;

create or replace function public.gnf_post_verified_wallet_deposit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'VERIFIED' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    insert into public.gnf_wallet_ledger (
      user_id, transaction_type, direction, amount, currency_code, source_type, source_id, transaction_reference, created_by
    ) values (
      new.user_id, 'MANUAL_DEPOSIT', 'CREDIT', new.amount, new.currency_code, 'wallet_deposit', new.id, new.payment_reference, auth.uid()
    ) on conflict (source_type, source_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.gnf_post_verified_wallet_deposit() from public, anon, authenticated;
drop trigger if exists gnf_wallet_deposit_ledger_after_write on public.gnf_wallet_deposits;
create trigger gnf_wallet_deposit_ledger_after_write
  after insert or update of status on public.gnf_wallet_deposits
  for each row execute function public.gnf_post_verified_wallet_deposit();

create or replace function public.gnf_post_credited_crypto_deposit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'CREDITED' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    insert into public.gnf_wallet_ledger (
      user_id, transaction_type, direction, amount, currency_code, source_type, source_id, transaction_reference, created_by
    ) values (
      new.user_id, 'CRYPTO_DEPOSIT', 'CREDIT', new.amount, new.currency_code, 'crypto_deposit', new.id, new.transaction_hash, auth.uid()
    ) on conflict (source_type, source_id) do nothing;
    new.credited_at := coalesce(new.credited_at, now());
  end if;
  return new;
end;
$$;
revoke all on function public.gnf_post_credited_crypto_deposit() from public, anon, authenticated;
drop trigger if exists gnf_crypto_deposit_ledger_after_write on public.gnf_crypto_deposits;
create trigger gnf_crypto_deposit_ledger_after_write
  before insert or update of status on public.gnf_crypto_deposits
  for each row execute function public.gnf_post_credited_crypto_deposit();

create trigger gnf_member_verifications_audit after insert or update or delete on public.gnf_member_verifications
  for each row execute function public.gnf_audit_change();
create trigger gnf_fraud_flags_audit after insert or update or delete on public.gnf_fraud_flags
  for each row execute function public.gnf_audit_change();
create trigger gnf_wallet_ledger_audit after insert or update or delete on public.gnf_wallet_ledger
  for each row execute function public.gnf_audit_change();
create trigger gnf_wallet_withdrawals_audit after insert or update or delete on public.gnf_wallet_withdrawals
  for each row execute function public.gnf_audit_change();
create trigger gnf_crypto_deposits_audit after insert or update or delete on public.gnf_crypto_deposits
  for each row execute function public.gnf_audit_change();
create trigger gnf_loan_settings_touch before update on public.gnf_loan_program_settings
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_loan_settings_audit after insert or update or delete on public.gnf_loan_program_settings
  for each row execute function public.gnf_audit_change();
create trigger gnf_loan_applications_touch before update on public.gnf_loan_applications
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_loan_applications_audit after insert or update or delete on public.gnf_loan_applications
  for each row execute function public.gnf_audit_change();
create trigger gnf_loans_touch before update on public.gnf_loans
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_loans_audit after insert or update or delete on public.gnf_loans
  for each row execute function public.gnf_audit_change();
create trigger gnf_loan_repayments_audit after insert or update or delete on public.gnf_loan_repayments
  for each row execute function public.gnf_audit_change();
create trigger gnf_savings_plans_touch before update on public.gnf_savings_plans
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_savings_plans_audit after insert or update or delete on public.gnf_savings_plans
  for each row execute function public.gnf_audit_change();
create trigger gnf_savings_accounts_touch before update on public.gnf_savings_accounts
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_savings_accounts_audit after insert or update or delete on public.gnf_savings_accounts
  for each row execute function public.gnf_audit_change();
create trigger gnf_savings_transactions_audit after insert or update or delete on public.gnf_savings_transactions
  for each row execute function public.gnf_audit_change();
create trigger gnf_investment_plans_touch before update on public.gnf_investment_plans
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_investment_plans_audit after insert or update or delete on public.gnf_investment_plans
  for each row execute function public.gnf_audit_change();
create trigger gnf_investments_touch before update on public.gnf_investments
  for each row execute function public.gnf_touch_updated_at();
create trigger gnf_investments_audit after insert or update or delete on public.gnf_investments
  for each row execute function public.gnf_audit_change();
create trigger gnf_loan_reminder_log_audit after insert or update or delete on public.gnf_loan_reminder_log
  for each row execute function public.gnf_audit_change();

commit;
