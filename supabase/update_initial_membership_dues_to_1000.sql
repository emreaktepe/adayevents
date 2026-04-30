-- İlk üyelik/giriş aidatı tutarını 1.000 TL olarak düzeltir.
-- Yıllık üyelik yenileme aidatı 500 TL kalır.
--
-- Bu script sadece onboarding/ilk başvuru ödeme kayıtlarını hedefler:
-- - Eski not: "Onboarding sırasında yapılan ödeme bildirimi"
-- - Yeni not: "İlk üyelik giriş aidatı ödeme bildirimi"
-- - PENDING-* referanslı başvuru ödemeleri

UPDATE public.dues_payments
SET
  amount = 1000,
  notes = COALESCE(NULLIF(notes, ''), 'İlk üyelik giriş aidatı ödeme bildirimi'),
  updated_at = NOW()
WHERE amount <> 1000
  AND (
    reference_number LIKE 'PENDING-%'
    OR notes ILIKE '%onboarding%'
    OR notes ILIKE '%ilk üyelik%'
    OR notes ILIKE '%giriş aidatı%'
  );

-- Kontrol sorgusu: ilk üyelik ödeme kayıtlarının güncel tutarlarını listeler.
SELECT
  id,
  user_id,
  amount,
  status,
  reference_number,
  notes,
  created_at,
  updated_at
FROM public.dues_payments
WHERE reference_number LIKE 'PENDING-%'
  OR notes ILIKE '%onboarding%'
  OR notes ILIKE '%ilk üyelik%'
  OR notes ILIKE '%giriş aidatı%'
ORDER BY created_at DESC;
