-- MKYM.STORE v4 Safe Additive Migration
-- Does NOT delete, alter IDs, or modify existing 192 products, brands, or categories.

-- 1) 100% Admin-Controlled UI/Theme/Animations/Bundles/Delivery/Payments config JSONB
alter table public.store_settings
  add column if not exists ui_config jsonb default '{}'::jsonb;

-- 2) Video support columns for promo banners & products (optional alongside images/image_url)
alter table public.promo_cards
  add column if not exists media_url text,
  add column if not exists poster_url text,
  add column if not exists cta_text text;

alter table public.products
  add column if not exists video_url text,
  add column if not exists poster_url text;

-- 3) Invoice, Payment Verification & Receipt URL columns on orders_log (metadata also stored in summary JSONB)
alter table public.orders_log
  add column if not exists invoice_number text,
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists governorate text,
  add column if not exists delivery_fee numeric default 0,
  add column if not exists payment_method text,
  add column if not exists receipt_url text,
  add column if not exists status text default 'قيد التحقق';

-- 4) Ensure admin can update orders_log (to verify receipts: قيد التحقق / تم تأكيد التحويل / مرفوض)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'orders_log' and policyname = 'orders_admin_update'
  ) then
    create policy orders_admin_update on public.orders_log
      for update using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

-- 5) Storage buckets (banners, products, receipts) — create in Supabase Dashboard if not yet created:
--    - banners  (Public)
--    - products (Public)
--    - receipts (Public read for WhatsApp link, anon/auth insert allowed)
insert into storage.buckets (id, name, public)
values ('banners', 'banners', true), ('products', 'products', true), ('receipts', 'receipts', true)
on conflict (id) do nothing;

-- Note: For public receipt upload by storefront checkout customers, ensure Storage policy allows INSERT on bucket 'receipts'.
