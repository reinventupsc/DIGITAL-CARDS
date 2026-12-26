-- Optional hosted persistence for shareable pages.
-- Run this in the Supabase SQL editor. Public pages can be read only by their
-- unguessable slug through the get_card_page RPC. Do not store highly sensitive data.

create table if not exists public.card_pages (
  slug text primary key check (slug ~ '^[a-f0-9]{16}$'),
  template_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.card_pages enable row level security;

drop policy if exists "Anyone can create a card page" on public.card_pages;
create policy "Anyone can create a card page"
  on public.card_pages for insert
  to anon, authenticated
  with check (
    length(slug) = 16
    and jsonb_typeof(payload) = 'object'
  );

drop policy if exists "Anyone can update a card page" on public.card_pages;
create policy "Anyone can update a card page"
  on public.card_pages for update
  to anon, authenticated
  using (true)
  with check (length(slug) = 16);

drop policy if exists "Anyone can delete a card page" on public.card_pages;
create policy "Anyone can delete a card page"
  on public.card_pages for delete
  to anon, authenticated
  using (true);

create or replace function public.get_card_page(page_slug text)
returns table(payload jsonb)
language sql
security definer
set search_path = public
stable
as $$
  select p.payload
  from public.card_pages p
  where p.slug = page_slug
  limit 1;
$$;

revoke all on function public.get_card_page(text) from public;
grant execute on function public.get_card_page(text) to anon, authenticated;

-- Note: the simple public write policies above are suitable only for a prototype.
-- Before public launch, replace them with rate-limited/server-mediated writes,
-- validation, size caps and a deletion ownership token. Never put service-role keys
-- in VITE_* variables.
