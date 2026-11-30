-- Sushi Panda unified site — document store used by backend/claude-shim.js
-- STATUS: reference migration written during handoff; review, then apply with `supabase db push`
-- (or paste into the SQL editor). The old catering table is kept for history; its read policy is tightened below.

-- 1. Document table: one row per document, same shape as the original runtime (collection / id / JSON data)
create table if not exists public.docs (
  collection text        not null,
  id         text        not null,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid        default auth.uid(),
  primary key (collection, id)
);
create index if not exists docs_collection_idx on public.docs (collection);

create or replace function public.docs_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before update on public.docs for each row execute function public.docs_touch();

-- 2. Admins: whoever is listed here may read/write everything. Add the owner after creating the auth user:
--    insert into public.admins(user_id) select id from auth.users where email = 'sushipanda.rs@gmail.com';
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;  -- no policies: invisible to clients

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Atomic shallow merge used by DocRef.update() (Firestore "update" semantics: top-level keys replaced)
create or replace function public.doc_update(p_collection text, p_id text, p_patch jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  update public.docs set data = data || p_patch where collection = p_collection and id = p_id;
  if not found then
    insert into public.docs(collection, id, data) values (p_collection, p_id, p_patch);
  end if;
end $$;
revoke execute on function public.doc_update(text, text, jsonb) from public, anon;
grant execute on function public.doc_update(text, text, jsonb) to authenticated;

grant select, insert, update, delete on public.docs to anon, authenticated;  -- Supabase default; RLS below narrows it

-- 4. Row level security — this is the ONLY thing protecting salaries, costs, recipes and sales.
alter table public.docs enable row level security;

-- Public (anyone, not signed in): menu, categories and public site settings
drop policy if exists docs_public_read on public.docs;
create policy docs_public_read on public.docs for select to anon, authenticated
  using (collection in ('items', 'cats') or (collection = 'settings' and id = 'site'));

-- Catering uses phone and WhatsApp. Do not allow anonymous writes to private documents.
drop policy if exists docs_inquiry_insert on public.docs;

-- Admin: everything (items, cats, settings/*, ingredients, recipes, costs, sales, inquiries)
drop policy if exists docs_admin_all on public.docs;
create policy docs_admin_all on public.docs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Older catering submissions remain readable only by the designated admin.
drop policy if exists "Anyone can submit an inquiry" on public.inquiries;
drop policy if exists "Authenticated users can view all inquiries" on public.inquiries;
drop policy if exists inquiries_admin_read on public.inquiries;
create policy inquiries_admin_read on public.inquiries for select to authenticated
  using (public.is_admin());

-- 5. Realtime (admin edits show up live on all open tabs; RLS applies to realtime too)
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- 6. Storage bucket for photos uploaded from the admin (public read, admin write)
insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict (id) do nothing;
drop policy if exists menu_public_read on storage.objects;
create policy menu_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'menu');
drop policy if exists menu_admin_write on storage.objects;
create policy menu_admin_write on storage.objects for insert to authenticated with check (bucket_id = 'menu' and public.is_admin());
drop policy if exists menu_admin_update on storage.objects;
create policy menu_admin_update on storage.objects for update to authenticated using (bucket_id = 'menu' and public.is_admin());
drop policy if exists menu_admin_delete on storage.objects;
create policy menu_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'menu' and public.is_admin());
