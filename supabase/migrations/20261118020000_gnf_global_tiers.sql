insert into public.gnf_tiers (name, group_size, currency_code, country_code, active)
select tier.name, tier.group_size, country.currency_code, country.country_code, true
from public.gnf_country_config as country
cross join (values ('Tier 1'::text, 5), ('Tier 2'::text, 10)) as tier(name, group_size)
where country.active = true
on conflict (country_code, name) do update set
  group_size = excluded.group_size,
  currency_code = excluded.currency_code,
  active = true;
