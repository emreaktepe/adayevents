-- Etkinlik silme: bilgili markalar FK'larını ON DELETE SET NULL yap
-- Run once in Supabase SQL editor.

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT con.conname, rel.relname AS table_name
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE con.contype = 'f'
      AND nsp.nspname = 'public'
      AND con.confrelid = 'public.events'::regclass
      AND rel.relname IN ('bilgili_brand_settings', 'bilgili_brands')
  LOOP
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', r.table_name, r.conname);
  END LOOP;
END $$;

ALTER TABLE public.bilgili_brand_settings
  ADD CONSTRAINT bilgili_brand_settings_popup_brand_event_id_fkey
    FOREIGN KEY (popup_brand_event_id) REFERENCES public.events(id) ON DELETE SET NULL,
  ADD CONSTRAINT bilgili_brand_settings_popup_public_event_id_fkey
    FOREIGN KEY (popup_public_event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.bilgili_brands
  ADD CONSTRAINT bilgili_brands_popup_event_id_fkey
    FOREIGN KEY (popup_event_id) REFERENCES public.events(id) ON DELETE SET NULL;
