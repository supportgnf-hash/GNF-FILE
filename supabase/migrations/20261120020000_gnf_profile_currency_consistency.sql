begin;

alter table public.gnf_country_config
  add constraint gnf_country_config_country_currency_unique
  unique (country_code, currency_code);

alter table public.gnf_profiles
  add constraint gnf_profiles_country_currency_fkey
  foreign key (country_code, currency_code)
  references public.gnf_country_config(country_code, currency_code)
  on update cascade;

commit;
