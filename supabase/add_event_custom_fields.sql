-- Etkinliklere özel kayıt alanları (ör. ücretli etkinlikte TC Kimlik No)
-- Admin etkinlik formundan alan tanımlanır, kayıt sırasında doldurulur.
-- Run this once in the Supabase SQL editor.

-- Alan tanımları: [{ "id": "...", "label": "TC Kimlik No", "type": "text", "required": true }, ...]
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS custom_fields jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.events.custom_fields IS 'Kayıt formuna eklenecek özel alan tanımları (JSON dizisi)';

-- Kayıt sırasında doldurulan değerler: { "TC Kimlik No": "12345678901", ... }
ALTER TABLE public.event_registrations
ADD COLUMN IF NOT EXISTS extra_data jsonb;

COMMENT ON COLUMN public.event_registrations.extra_data IS 'Etkinliğe özel alanların kayıt sırasında girilen değerleri (JSON)';
