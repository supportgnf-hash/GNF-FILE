begin;

alter table public.gnf_profiles
  add column if not exists avatar_url text;

grant update (avatar_url) on public.gnf_profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gnf-headshots', 'gnf-headshots', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "GNF headshots are publicly readable" on storage.objects;
drop policy if exists "Members read their own GNF headshot" on storage.objects;
drop policy if exists "Members upload their own GNF headshot" on storage.objects;
drop policy if exists "Members update their own GNF headshot" on storage.objects;
drop policy if exists "Members delete their own GNF headshot" on storage.objects;

create policy "Members read their own GNF headshot"
  on storage.objects for select to authenticated
  using (bucket_id = 'gnf-headshots' and ((storage.foldername(name))[1] = auth.uid()::text or public.gnf_is_admin()));

create policy "Members upload their own GNF headshot"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'gnf-headshots' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Members update their own GNF headshot"
  on storage.objects for update to authenticated
  using (bucket_id = 'gnf-headshots' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'gnf-headshots' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Members delete their own GNF headshot"
  on storage.objects for delete to authenticated
  using (bucket_id = 'gnf-headshots' and (storage.foldername(name))[1] = auth.uid()::text);

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'gnf_profiles', 'gnf_notifications', 'gnf_contributions',
      'gnf_payment_submissions', 'gnf_payouts', 'gnf_safety_deposits',
      'gnf_referral_discounts', 'gnf_support_tickets', 'gnf_wallet_deposits'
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
