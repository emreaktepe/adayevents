-- Etkinlikler için dekont toplama + yedek liste aç/kapa
-- Run this once in the Supabase SQL editor.

-- 1) events: ücret, dekont zorunluluğu, yedek liste anahtarı
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS price numeric,
ADD COLUMN IF NOT EXISTS requires_receipt boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS allow_waitlist boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.events.price IS 'Etkinlik ücreti (TL). NULL veya 0 = ücretsiz.';
COMMENT ON COLUMN public.events.requires_receipt IS 'true ise kayıt öncesi ödeme bilgileri gösterilir ve dekont yüklenmeden kayıt tamamlanmaz.';
COMMENT ON COLUMN public.events.allow_waitlist IS 'false ise kontenjan dolduğunda yedek liste oluşmaz, kayıt kapanır.';

-- 2) event_registrations: dekont dosya yolu
ALTER TABLE public.event_registrations
ADD COLUMN IF NOT EXISTS receipt_file_path text;

COMMENT ON COLUMN public.event_registrations.receipt_file_path IS 'Etkinlik ödeme dekontu dosya yolu (graduation-documents bucket, event-receipts/ klasörü)';

-- 3) Storage policy: misafirler (anon) ve üyeler event-receipts/ klasörüne dekont yükleyebilsin.
-- graduation-documents bucket'ı private kalır; okuma sadece admin signed URL ile yapılır.
DROP POLICY IF EXISTS "Anyone can upload event receipts" ON storage.objects;
CREATE POLICY "Anyone can upload event receipts"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'graduation-documents'
  AND (storage.foldername(name))[1] = 'event-receipts'
);
