begin;

-- Reuse the quota table created by the core schema so translation and
-- transcription share the same server-side per-client rate limit.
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

  insert into public.gnf_translation_quotas (client_key, window_started_at, request_count)
  values (_client_key, now(), 1)
  on conflict (client_key) do update set
    window_started_at = case
      when public.gnf_translation_quotas.window_started_at < now() - interval '1 hour' then now()
      else public.gnf_translation_quotas.window_started_at
    end,
    request_count = case
      when public.gnf_translation_quotas.window_started_at < now() - interval '1 hour' then 1
      else public.gnf_translation_quotas.request_count + 1
    end
  returning request_count into v_count;

  return v_count <= 20;
end;
$$;

revoke all on function public.consume_gnf_translation_quota(text) from public;
grant execute on function public.consume_gnf_translation_quota(text) to anon, authenticated;
commit;
