-- Seed the 193 UN member states plus the Holy See and State of Palestine (195 total).
-- Country names, ISO alpha-2 codes, currencies, symbols, and official-language metadata
-- are based on https://github.com/mledoze/countries (CC0).
insert into public.gnf_country_config
  (country_code, country_name, currency_code, currency_symbol, primary_language, active)
values
  ('AD', 'Andorra', 'EUR', '€', 'Catalan', true),
  ('AE', 'United Arab Emirates', 'AED', 'د.إ', 'Arabic', true),
  ('AF', 'Afghanistan', 'AFN', '؋', 'Dari', true),
  ('AG', 'Antigua and Barbuda', 'XCD', '$', 'English', true),
  ('AL', 'Albania', 'ALL', 'L', 'Albanian', true),
  ('AM', 'Armenia', 'AMD', '֏', 'Armenian', true),
  ('AO', 'Angola', 'AOA', 'Kz', 'Portuguese', true),
  ('AR', 'Argentina', 'ARS', '$', 'Guaraní', true),
  ('AT', 'Austria', 'EUR', '€', 'Austro-Bavarian German', true),
  ('AU', 'Australia', 'AUD', '$', 'English', true),
  ('AZ', 'Azerbaijan', 'AZN', '₼', 'Azerbaijani', true),
  ('BA', 'Bosnia and Herzegovina', 'BAM', 'KM', 'Bosnian', true),
  ('BB', 'Barbados', 'BBD', '$', 'English', true),
  ('BD', 'Bangladesh', 'BDT', '৳', 'Bengali', true),
  ('BE', 'Belgium', 'EUR', '€', 'German', true),
  ('BF', 'Burkina Faso', 'XOF', 'Fr', 'French', true),
  ('BG', 'Bulgaria', 'EUR', '€', 'Bulgarian', true),
  ('BH', 'Bahrain', 'BHD', '.د.ب', 'Arabic', true),
  ('BI', 'Burundi', 'BIF', 'Fr', 'French', true),
  ('BJ', 'Benin', 'XOF', 'Fr', 'French', true),
  ('BN', 'Brunei', 'BND', '$', 'Malay', true),
  ('BO', 'Bolivia', 'BOB', 'Bs.', 'Aymara', true),
  ('BR', 'Brazil', 'BRL', 'R$', 'Portuguese', true),
  ('BS', 'Bahamas', 'BSD', '$', 'English', true),
  ('BT', 'Bhutan', 'BTN', 'Nu.', 'Dzongkha', true),
  ('BW', 'Botswana', 'BWP', 'P', 'English', true),
  ('BY', 'Belarus', 'BYN', 'Br', 'Belarusian', true),
  ('BZ', 'Belize', 'BZD', '$', 'Belizean Creole', true),
  ('CA', 'Canada', 'CAD', '$', 'English', true),
  ('CD', 'DR Congo', 'CDF', 'FC', 'French', true),
  ('CF', 'Central African Republic', 'XAF', 'Fr', 'French', true),
  ('CG', 'Congo', 'XAF', 'Fr', 'French', true),
  ('CH', 'Switzerland', 'CHF', 'Fr.', 'French', true),
  ('CI', 'Ivory Coast', 'XOF', 'Fr', 'French', true),
  ('CL', 'Chile', 'CLP', '$', 'Spanish', true),
  ('CM', 'Cameroon', 'XAF', 'Fr', 'English', true),
  ('CN', 'China', 'CNY', '¥', 'Chinese', true),
  ('CO', 'Colombia', 'COP', '$', 'Spanish', true),
  ('CR', 'Costa Rica', 'CRC', '₡', 'Spanish', true),
  ('CU', 'Cuba', 'CUP', '$', 'Spanish', true),
  ('CV', 'Cape Verde', 'CVE', 'Esc', 'Portuguese', true),
  ('CY', 'Cyprus', 'EUR', '€', 'Greek', true),
  ('CZ', 'Czechia', 'CZK', 'Kč', 'Czech', true),
  ('DE', 'Germany', 'EUR', '€', 'German', true),
  ('DJ', 'Djibouti', 'DJF', 'Fr', 'Arabic', true),
  ('DK', 'Denmark', 'DKK', 'kr', 'Danish', true),
  ('DM', 'Dominica', 'XCD', '$', 'English', true),
  ('DO', 'Dominican Republic', 'DOP', '$', 'Spanish', true),
  ('DZ', 'Algeria', 'DZD', 'د.ج', 'Arabic', true),
  ('EC', 'Ecuador', 'USD', '$', 'Spanish', true),
  ('EE', 'Estonia', 'EUR', '€', 'Estonian', true),
  ('EG', 'Egypt', 'EGP', '£', 'Arabic', true),
  ('ER', 'Eritrea', 'ERN', 'Nfk', 'Arabic', true),
  ('ES', 'Spain', 'EUR', '€', 'Spanish', true),
  ('ET', 'Ethiopia', 'ETB', 'Br', 'Amharic', true),
  ('FI', 'Finland', 'EUR', '€', 'Finnish', true),
  ('FJ', 'Fiji', 'FJD', '$', 'English', true),
  ('FM', 'Micronesia', 'USD', '$', 'English', true),
  ('FR', 'France', 'EUR', '€', 'French', true),
  ('GA', 'Gabon', 'XAF', 'Fr', 'French', true),
  ('GB', 'United Kingdom', 'GBP', '£', 'English', true),
  ('GD', 'Grenada', 'XCD', '$', 'English', true),
  ('GE', 'Georgia', 'GEL', '₾', 'Georgian', true),
  ('GH', 'Ghana', 'GHS', '₵', 'English', true),
  ('GM', 'Gambia', 'GMD', 'D', 'English', true),
  ('GN', 'Guinea', 'GNF', 'Fr', 'French', true),
  ('GQ', 'Equatorial Guinea', 'XAF', 'Fr', 'French', true),
  ('GR', 'Greece', 'EUR', '€', 'Greek', true),
  ('GT', 'Guatemala', 'GTQ', 'Q', 'Spanish', true),
  ('GW', 'Guinea-Bissau', 'XOF', 'Fr', 'Portuguese', true),
  ('GY', 'Guyana', 'GYD', '$', 'English', true),
  ('HN', 'Honduras', 'HNL', 'L', 'Spanish', true),
  ('HR', 'Croatia', 'EUR', '€', 'Croatian', true),
  ('HT', 'Haiti', 'HTG', 'G', 'French', true),
  ('HU', 'Hungary', 'HUF', 'Ft', 'Hungarian', true),
  ('ID', 'Indonesia', 'IDR', 'Rp', 'Indonesian', true),
  ('IE', 'Ireland', 'EUR', '€', 'English', true),
  ('IL', 'Israel', 'ILS', '₪', 'Arabic', true),
  ('IN', 'India', 'INR', '₹', 'English', true),
  ('IQ', 'Iraq', 'IQD', 'ع.د', 'Arabic', true),
  ('IR', 'Iran', 'IRR', '﷼', 'Persian (Farsi)', true),
  ('IS', 'Iceland', 'ISK', 'kr', 'Icelandic', true),
  ('IT', 'Italy', 'EUR', '€', 'Italian', true),
  ('JM', 'Jamaica', 'JMD', '$', 'English', true),
  ('JO', 'Jordan', 'JOD', 'د.ا', 'Arabic', true),
  ('JP', 'Japan', 'JPY', '¥', 'Japanese', true),
  ('KE', 'Kenya', 'KES', 'Sh', 'English', true),
  ('KG', 'Kyrgyzstan', 'KGS', 'с', 'Kyrgyz', true),
  ('KH', 'Cambodia', 'KHR', '៛', 'Khmer', true),
  ('KI', 'Kiribati', 'AUD', '$', 'English', true),
  ('KM', 'Comoros', 'KMF', 'Fr', 'Arabic', true),
  ('KN', 'Saint Kitts and Nevis', 'XCD', '$', 'English', true),
  ('KP', 'North Korea', 'KPW', '₩', 'Korean', true),
  ('KR', 'South Korea', 'KRW', '₩', 'Korean', true),
  ('KW', 'Kuwait', 'KWD', 'د.ك', 'Arabic', true),
  ('KZ', 'Kazakhstan', 'KZT', '₸', 'Kazakh', true),
  ('LA', 'Laos', 'LAK', '₭', 'Lao', true),
  ('LB', 'Lebanon', 'LBP', 'ل.ل', 'Arabic', true),
  ('LC', 'Saint Lucia', 'XCD', '$', 'English', true),
  ('LI', 'Liechtenstein', 'CHF', 'Fr', 'German', true),
  ('LK', 'Sri Lanka', 'LKR', 'Rs රු', 'Sinhala', true),
  ('LR', 'Liberia', 'LRD', '$', 'English', true),
  ('LS', 'Lesotho', 'LSL', 'L', 'English', true),
  ('LT', 'Lithuania', 'EUR', '€', 'Lithuanian', true),
  ('LU', 'Luxembourg', 'EUR', '€', 'German', true),
  ('LV', 'Latvia', 'EUR', '€', 'Latvian', true),
  ('LY', 'Libya', 'LYD', 'ل.د', 'Arabic', true),
  ('MA', 'Morocco', 'MAD', 'د.م.', 'Arabic', true),
  ('MC', 'Monaco', 'EUR', '€', 'French', true),
  ('MD', 'Moldova', 'MDL', 'L', 'Moldavian', true),
  ('ME', 'Montenegro', 'EUR', '€', 'Montenegrin', true),
  ('MG', 'Madagascar', 'MGA', 'Ar', 'French', true),
  ('MH', 'Marshall Islands', 'USD', '$', 'English', true),
  ('MK', 'North Macedonia', 'MKD', 'den', 'Macedonian', true),
  ('ML', 'Mali', 'XOF', 'Fr', 'French', true),
  ('MM', 'Myanmar', 'MMK', 'Ks', 'Burmese', true),
  ('MN', 'Mongolia', 'MNT', '₮', 'Mongolian', true),
  ('MR', 'Mauritania', 'MRU', 'UM', 'Arabic', true),
  ('MT', 'Malta', 'EUR', '€', 'English', true),
  ('MU', 'Mauritius', 'MUR', '₨', 'English', true),
  ('MV', 'Maldives', 'MVR', '.ރ', 'Maldivian', true),
  ('MW', 'Malawi', 'MWK', 'MK', 'English', true),
  ('MX', 'Mexico', 'MXN', '$', 'Spanish', true),
  ('MY', 'Malaysia', 'MYR', 'RM', 'English', true),
  ('MZ', 'Mozambique', 'MZN', 'MT', 'Portuguese', true),
  ('NA', 'Namibia', 'NAD', '$', 'Afrikaans', true),
  ('NE', 'Niger', 'XOF', 'Fr', 'French', true),
  ('NG', 'Nigeria', 'NGN', '₦', 'English', true),
  ('NI', 'Nicaragua', 'NIO', 'C$', 'Spanish', true),
  ('NL', 'Netherlands', 'EUR', '€', 'Dutch', true),
  ('NO', 'Norway', 'NOK', 'kr', 'Norwegian Nynorsk', true),
  ('NP', 'Nepal', 'NPR', '₨', 'Nepali', true),
  ('NR', 'Nauru', 'AUD', '$', 'English', true),
  ('NZ', 'New Zealand', 'NZD', '$', 'English', true),
  ('OM', 'Oman', 'OMR', 'ر.ع.', 'Arabic', true),
  ('PA', 'Panama', 'PAB', 'B/.', 'Spanish', true),
  ('PE', 'Peru', 'PEN', 'S/.', 'Aymara', true),
  ('PG', 'Papua New Guinea', 'PGK', 'K', 'English', true),
  ('PH', 'Philippines', 'PHP', '₱', 'English', true),
  ('PK', 'Pakistan', 'PKR', '₨', 'English', true),
  ('PL', 'Poland', 'PLN', 'zł', 'Polish', true),
  ('PS', 'Palestine', 'EGP', 'E£', 'Arabic', true),
  ('PT', 'Portugal', 'EUR', '€', 'Portuguese', true),
  ('PW', 'Palau', 'USD', '$', 'English', true),
  ('PY', 'Paraguay', 'PYG', '₲', 'Guaraní', true),
  ('QA', 'Qatar', 'QAR', 'ر.ق', 'Arabic', true),
  ('RO', 'Romania', 'RON', 'lei', 'Romanian', true),
  ('RS', 'Serbia', 'RSD', 'дин.', 'Serbian', true),
  ('RU', 'Russia', 'RUB', '₽', 'Russian', true),
  ('RW', 'Rwanda', 'RWF', 'Fr', 'English', true),
  ('SA', 'Saudi Arabia', 'SAR', 'ر.س', 'Arabic', true),
  ('SB', 'Solomon Islands', 'SBD', '$', 'English', true),
  ('SC', 'Seychelles', 'SCR', '₨', 'Seychellois Creole', true),
  ('SD', 'Sudan', 'SDG', 'PT', 'Arabic', true),
  ('SE', 'Sweden', 'SEK', 'kr', 'Swedish', true),
  ('SG', 'Singapore', 'SGD', '$', 'English', true),
  ('SI', 'Slovenia', 'EUR', '€', 'Slovene', true),
  ('SK', 'Slovakia', 'EUR', '€', 'Slovak', true),
  ('SL', 'Sierra Leone', 'SLE', 'Le', 'English', true),
  ('SM', 'San Marino', 'EUR', '€', 'Italian', true),
  ('SN', 'Senegal', 'XOF', 'Fr', 'French', true),
  ('SO', 'Somalia', 'SOS', 'Sh', 'Arabic', true),
  ('SR', 'Suriname', 'SRD', '$', 'Dutch', true),
  ('SS', 'South Sudan', 'SSP', '£', 'English', true),
  ('ST', 'São Tomé and Príncipe', 'STN', 'Db', 'Portuguese', true),
  ('SV', 'El Salvador', 'USD', '$', 'Spanish', true),
  ('SY', 'Syria', 'SYP', '£', 'Arabic', true),
  ('SZ', 'Eswatini', 'SZL', 'L', 'English', true),
  ('TD', 'Chad', 'XAF', 'Fr', 'Arabic', true),
  ('TG', 'Togo', 'XOF', 'Fr', 'French', true),
  ('TH', 'Thailand', 'THB', '฿', 'Thai', true),
  ('TJ', 'Tajikistan', 'TJS', 'ЅМ', 'Russian', true),
  ('TL', 'Timor-Leste', 'USD', '$', 'Portuguese', true),
  ('TM', 'Turkmenistan', 'TMT', 'm', 'Russian', true),
  ('TN', 'Tunisia', 'TND', 'د.ت', 'Arabic', true),
  ('TO', 'Tonga', 'TOP', 'T$', 'English', true),
  ('TR', 'Türkiye', 'TRY', '₺', 'Turkish', true),
  ('TT', 'Trinidad and Tobago', 'TTD', '$', 'English', true),
  ('TV', 'Tuvalu', 'AUD', '$', 'English', true),
  ('TZ', 'Tanzania', 'TZS', 'Sh', 'English', true),
  ('UA', 'Ukraine', 'UAH', '₴', 'Ukrainian', true),
  ('UG', 'Uganda', 'UGX', 'Sh', 'English', true),
  ('US', 'United States', 'USD', '$', 'English', true),
  ('UY', 'Uruguay', 'UYU', '$', 'Spanish', true),
  ('UZ', 'Uzbekistan', 'UZS', 'so''m', 'Russian', true),
  ('VA', 'Vatican City', 'EUR', '€', 'Italian', true),
  ('VC', 'Saint Vincent and the Grenadines', 'XCD', '$', 'English', true),
  ('VE', 'Venezuela', 'VES', 'Bs.S.', 'Spanish', true),
  ('VN', 'Vietnam', 'VND', '₫', 'Vietnamese', true),
  ('VU', 'Vanuatu', 'VUV', 'Vt', 'Bislama', true),
  ('WS', 'Samoa', 'WST', 'T', 'English', true),
  ('YE', 'Yemen', 'YER', '﷼', 'Arabic', true),
  ('ZA', 'South Africa', 'ZAR', 'R', 'Afrikaans', true),
  ('ZM', 'Zambia', 'ZMW', 'ZK', 'English', true),
  ('ZW', 'Zimbabwe', 'BWP', 'P', 'Chibarwe', true)
on conflict (country_code) do update set
  country_name = excluded.country_name,
  currency_code = excluded.currency_code,
  currency_symbol = excluded.currency_symbol,
  primary_language = excluded.primary_language,
  active = true,
  updated_at = now();

create or replace function public.gnf_require_current_member_agreement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_country_code text;
  v_agreement_id uuid;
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

  if lower(coalesce(new.raw_user_meta_data ->> 'agreement_accepted', 'false')) <> 'true' then
    raise exception 'Accept the current member agreement before registering';
  end if;

  begin
    v_agreement_id := nullif(new.raw_user_meta_data ->> 'agreement_version_id', '')::uuid;
  exception when invalid_text_representation then
    v_agreement_id := null;
  end;

  if v_agreement_id is null or not exists (
    select 1 from public.gnf_agreement_versions
    where id = v_agreement_id
      and country_code = v_country_code
      and status = 'published'
  ) then
    raise exception 'A current published agreement is required for this country';
  end if;

  return new;
end;
$$;

drop trigger if exists gnf_require_current_member_agreement on auth.users;
create trigger gnf_require_current_member_agreement
before insert on auth.users
for each row execute function public.gnf_require_current_member_agreement();
