-- Pop-up Market kampanya yönetimi
-- Run once in Supabase SQL editor (after add_bilgili_brands.sql).

-- events: pop-up etkinlik rolü
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS popup_event_role text
  CHECK (popup_event_role IS NULL OR popup_event_role IN ('brand_application', 'public_visitor'));

COMMENT ON COLUMN public.events.popup_event_role IS 'Otomatik pop-up kampanya etkinlikleri: brand_application | public_visitor';

-- bilgili_brands: pop-up başvuru durumu (vitrin onayından bağımsız)
ALTER TABLE public.bilgili_brands
ADD COLUMN IF NOT EXISTS popup_application_status text NOT NULL DEFAULT 'none'
  CHECK (popup_application_status IN ('none', 'pending', 'approved', 'rejected'));

COMMENT ON COLUMN public.bilgili_brands.popup_application_status IS 'Pop-up market katılım onay durumu';

-- Pop-up red gerekçesi (marka sahibine gösterilir)
ALTER TABLE public.bilgili_brands
ADD COLUMN IF NOT EXISTS popup_rejection_reason text;

COMMENT ON COLUMN public.bilgili_brands.popup_rejection_reason IS 'Pop-up başvurusu red gerekçesi — marka sahibine gösterilir';

-- bilgili_brand_settings: kampanya alanları
ALTER TABLE public.bilgili_brand_settings
ADD COLUMN IF NOT EXISTS popup_campaign_active boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS popup_cta_visible boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS popup_brand_applications_open boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS popup_brand_event_id uuid REFERENCES public.events(id),
ADD COLUMN IF NOT EXISTS popup_public_event_id uuid REFERENCES public.events(id),
ADD COLUMN IF NOT EXISTS popup_brand_event_active boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS popup_public_event_active boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS popup_campaign_title text DEFAULT 'A Day Pop-Up Market',
ADD COLUMN IF NOT EXISTS popup_campaign_dates text;
