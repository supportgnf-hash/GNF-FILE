begin;

create index if not exists gnf_translation_quotas_window_started_idx
  on public.gnf_translation_quotas(window_started_at);

create or replace function public.consume_gnf_translation_quota(_client_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if _client_key is null or _client_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  delete from public.gnf_translation_quotas
  where window_started_at < now() - interval '30 days';

  insert into public.gnf_translation_quotas (client_key, window_started_at, request_count)
  values (_client_key, now(), 1)
  on conflict (client_key) do update set
    window_started_at = case
      when public.gnf_translation_quotas.window_started_at < now() - interval '1 hour' then now()
      else public.gnf_translation_quotas.window_started_at
    end,
    request_count = case
      when public.gnf_translation_quotas.window_started_at < now() - interval '1 hour' then 1
      else least(public.gnf_translation_quotas.request_count + 1, 21)
    end
  returning request_count into v_count;

  return v_count <= 20;
end;
$$;

revoke all on function public.consume_gnf_translation_quota(text) from public, anon, authenticated;
grant execute on function public.consume_gnf_translation_quota(text) to service_role;

alter table public.gnf_public_inquiries add column if not exists request_id uuid;
update public.gnf_public_inquiries set request_id = gen_random_uuid() where request_id is null;
alter table public.gnf_public_inquiries alter column request_id set default gen_random_uuid();
alter table public.gnf_public_inquiries alter column request_id set not null;
create unique index if not exists gnf_public_inquiries_request_id_idx
  on public.gnf_public_inquiries(request_id);

drop function public.submit_gnf_public_inquiry(text, text, text, text, text);

create function public.submit_gnf_public_inquiry(
  _request_id uuid,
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
  v_existing public.gnf_public_inquiries%rowtype;
begin
  if _request_id is null then raise exception 'Invalid request'; end if;
  if _client_key is null or _client_key !~ '^[a-f0-9]{64}$' then raise exception 'Invalid request'; end if;
  if length(btrim(coalesce(_full_name, ''))) not between 2 and 100 then raise exception 'Invalid name'; end if;
  if length(btrim(coalesce(_email, ''))) not between 3 and 254
    or btrim(_email) !~* '^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email'; end if;
  if btrim(coalesce(_category, '')) not in ('Membership', 'Contributions', 'Payouts & cycle timing', 'Account access', 'Something else') then
    raise exception 'Invalid category';
  end if;
  if length(btrim(coalesce(_message, ''))) not between 10 and 5000 then raise exception 'Invalid message'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(_request_id::text, 0));

  select * into v_existing
  from public.gnf_public_inquiries
  where request_id = _request_id;

  if found then
    if v_existing.full_name = btrim(_full_name)
      and v_existing.email = lower(btrim(_email))
      and v_existing.category = btrim(_category)
      and v_existing.message = btrim(_message) then
      return true;
    end if;
    raise exception 'Idempotency key reused with different request data';
  end if;

  delete from public.gnf_public_inquiry_rate_limits
  where window_started_at < now() - interval '30 days';

  insert into public.gnf_public_inquiry_rate_limits(client_key, window_started_at, request_count)
  values (_client_key, now(), 1)
  on conflict (client_key) do update set
    window_started_at = case
      when public.gnf_public_inquiry_rate_limits.window_started_at < now() - interval '1 hour' then now()
      else public.gnf_public_inquiry_rate_limits.window_started_at
    end,
    request_count = case
      when public.gnf_public_inquiry_rate_limits.window_started_at < now() - interval '1 hour' then 1
      else least(public.gnf_public_inquiry_rate_limits.request_count + 1, 4)
    end
  returning request_count into v_request_count;

  if v_request_count > 3 then return false; end if;

  insert into public.gnf_public_inquiries (request_id, full_name, email, category, message)
  values (_request_id, btrim(_full_name), lower(btrim(_email)), btrim(_category), btrim(_message));
  return true;
end;
$$;

revoke all on function public.submit_gnf_public_inquiry(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_gnf_public_inquiry(uuid, text, text, text, text, text) to service_role;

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
begin
  return public.submit_gnf_public_inquiry(
    pg_catalog.gen_random_uuid(),
    _client_key,
    _full_name,
    _email,
    _category,
    _message
  );
end;
$$;

revoke all on function public.submit_gnf_public_inquiry(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_gnf_public_inquiry(text, text, text, text, text) to service_role;

commit;
