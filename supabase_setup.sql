-- Ingreen catalogue schema and access policies
-- Run in Supabase SQL Editor after reviewing.

create extension if not exists pgcrypto;

create table if not exists public.catalog_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  cover_image_path text,
  featured boolean not null default false,
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  description text not null default '',
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null unique,
  alt_text text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists products_category_active_order_idx
  on public.products (category_id, active, display_order);
create index if not exists product_images_product_order_idx
  on public.product_images (product_id, display_order);

alter table public.catalog_admins enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;

revoke all on table public.catalog_admins from anon, authenticated;
grant select on table public.categories, public.products, public.product_images to anon, authenticated;
grant insert, update, delete on table public.categories, public.products, public.product_images to authenticated;

create or replace function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.catalog_admins ca
    where ca.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_catalog_admin() from public;
grant execute on function public.is_catalog_admin() to authenticated;

drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories"
  on public.categories for select to anon, authenticated
  using (active);

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories for all to authenticated
  using ((select public.is_catalog_admin()))
  with check ((select public.is_catalog_admin()));

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select to anon, authenticated
  using (
    active and exists (
      select 1 from public.categories c
      where c.id = products.category_id and c.active
    )
  );

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all to authenticated
  using ((select public.is_catalog_admin()))
  with check ((select public.is_catalog_admin()));

drop policy if exists "Public can read images for active products" on public.product_images;
create policy "Public can read images for active products"
  on public.product_images for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      join public.categories c on c.id = p.category_id
      where p.id = product_images.product_id and p.active and c.active
    )
  );

drop policy if exists "Admins can manage product images" on public.product_images;
create policy "Admins can manage product images"
  on public.product_images for all to authenticated
  using ((select public.is_catalog_admin()))
  with check ((select public.is_catalog_admin()));

-- Public bucket reads are handled by Supabase Storage. These policies allow
-- only catalog admins to upload, replace, or delete files in product-images.
drop policy if exists "Catalog admins can upload product images" on storage.objects;
create policy "Catalog admins can upload product images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (select public.is_catalog_admin())
  );

drop policy if exists "Catalog admins can update product images" on storage.objects;
create policy "Catalog admins can update product images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'product-images'
    and (select public.is_catalog_admin())
  )
  with check (
    bucket_id = 'product-images'
    and (select public.is_catalog_admin())
  );

drop policy if exists "Catalog admins can delete product images" on storage.objects;
create policy "Catalog admins can delete product images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'product-images'
    and (select public.is_catalog_admin())
  );
