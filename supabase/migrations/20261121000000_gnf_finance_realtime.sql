begin;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.gnf_loan_program_settings'::regclass
      and conname = 'gnf_loan_program_requires_published_terms'
  ) then
    alter table public.gnf_loan_program_settings
      add constraint gnf_loan_program_requires_published_terms
      check (
        not program_active
        or (
          maximum_loan_amount is not null
          and annual_interest_rate is not null
          and minimum_repayment_periods is not null
          and maximum_repayment_periods is not null
          and terms_version is not null
          and length(btrim(terms_version)) > 0
          and terms_content is not null
          and length(btrim(terms_content)) >= 200
        )
      );
  end if;
end;
$$;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'gnf_member_verifications',
      'gnf_fraud_flags',
      'gnf_wallet_ledger',
      'gnf_wallet_withdrawals',
      'gnf_crypto_deposits',
      'gnf_loan_program_settings',
      'gnf_loan_applications',
      'gnf_loans',
      'gnf_loan_repayments',
      'gnf_savings_plans',
      'gnf_savings_accounts',
      'gnf_savings_transactions',
      'gnf_investment_plans',
      'gnf_investments',
      'gnf_loan_reminder_log'
    ] loop
      if to_regclass(format('public.%I', table_name)) is not null
        and not exists (
          select 1 from pg_catalog.pg_publication_tables
          where pubname = 'supabase_realtime'
            and schemaname = 'public'
            and tablename = table_name
        ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end;
$$;

commit;
