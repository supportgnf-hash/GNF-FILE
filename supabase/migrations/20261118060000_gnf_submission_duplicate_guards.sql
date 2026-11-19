begin;

create unique index if not exists gnf_wallet_deposits_user_reference_uidx
  on public.gnf_wallet_deposits (user_id, lower(btrim(payment_reference)));

create unique index if not exists gnf_payment_submissions_user_reference_uidx
  on public.gnf_payment_submissions (user_id, lower(btrim(payment_reference)));

create unique index if not exists gnf_contributions_group_member_cycle_uidx
  on public.gnf_contributions (group_id, user_id, lower(btrim(cycle_label)));

commit;
