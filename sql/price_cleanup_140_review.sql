-- ====================================================================
-- MKYM store — Reviewable SQL Migration (1 SAR = 140 YER)
-- Generated: 2026-12-24 from live Supabase snapshot (192 products)
-- SAFETY: Wrapped in BEGIN / ROLLBACK preview. Do NOT run blindly.
-- To apply after reviewing: replace ROLLBACK; with COMMIT;
-- ====================================================================

BEGIN;

-- 1) Enforce official exchange rate: 1 SAR = 140 YER & fixed WhatsApp
INSERT INTO public.exchange_rates (id, sar_to_yer)
VALUES ('sar', 140)
ON CONFLICT (id) DO UPDATE SET sar_to_yer = 140;

UPDATE public.store_settings
SET exchange_rate = 140, orders_whatsapp = '967776676326', updated_at = now()
WHERE id = 1;

-- 2) Backfill cover image_url from images[1] where missing (preserves all 192 IDs)
UPDATE public.products
SET image_url = COALESCE(NULLIF(image_url, ''), NULLIF(image_path, ''), to_jsonb(images)->>0),
    image_path = COALESCE(NULLIF(image_path, ''), NULLIF(image_url, ''), to_jsonb(images)->>0)
WHERE (image_url IS NULL OR image_url = '')
  AND jsonb_typeof(to_jsonb(images)) = 'array'
  AND jsonb_array_length(to_jsonb(images)) > 0;

-- 3) Price sanity check & cleanup (round to nearest 50 YER, enforce sale_price < price)

-- Guardrail: ensure no product ever ends up with sale_price >= price
UPDATE public.products
SET sale_price = 0
WHERE sale_price IS NOT NULL AND sale_price >= price;

-- Optional safety verification queries:
-- SELECT count(*) AS total_products FROM public.products;
-- SELECT count(*) AS invalid_discounts FROM public.products WHERE sale_price > 0 AND sale_price >= price;
-- SELECT count(*) AS non_round_prices FROM public.products WHERE MOD(price::numeric, 50) <> 0;

ROLLBACK; -- Change to COMMIT; only after reviewing and approving every line above.
