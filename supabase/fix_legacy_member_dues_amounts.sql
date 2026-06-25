-- =============================================================================
-- Eski üyelerin yanlış 1000 TL kaydedilmiş ödemelerini 500 TL'ye düzeltir.
-- =============================================================================
--
-- Bağlam:
--   `is_legacy_member = true` olan kullanıcılar (excel ile aktarılmış 1260 üye)
--   GİRİŞ AİDATINDAN MUAFTIR ve sadece YILLIK AİDAT (500 TL) öderler.
--
--   Sistemde önceki sürümde, `is_legacy_member` bayrağı oluşmadan önce yapılan
--   ödeme bildirimlerinde otomatik 1000 TL yazılmış olabilir. Bu script o
--   kayıtları yıllık aidat tutarına (500 TL) çekiyor.
-- =============================================================================

-- ÖNCE: Etkilenecek kayıtları doğrula (dry-run sayım)
SELECT COUNT(*) AS rows_to_fix
FROM public.dues_payments p
INNER JOIN public.alumni a ON a.user_id = p.user_id
WHERE a.is_legacy_member = true
  AND p.amount = 1000;

-- Detay listesi (önce gözle kontrol et, sonra UPDATE'i çalıştır)
SELECT
  p.id          AS payment_id,
  a.member_id,
  a.first_name,
  a.last_name,
  p.amount,
  p.status,
  p.reference_number,
  p.notes,
  p.payment_date
FROM public.dues_payments p
INNER JOIN public.alumni a ON a.user_id = p.user_id
WHERE a.is_legacy_member = true
  AND p.amount = 1000
ORDER BY p.payment_date DESC NULLS LAST
LIMIT 50;


-- DÜZELTME: Eski üye ödemelerini 500 TL'ye çek
UPDATE public.dues_payments p
SET
  amount = 500,
  notes = CASE
    WHEN p.notes IS NULL OR p.notes = '' THEN
      'Yıllık üyelik aidatı (eski üye - giriş aidatı muafiyeti)'
    WHEN p.notes ILIKE '%giriş aidatı%' OR p.notes ILIKE '%ilk üyelik%' THEN
      REPLACE(REPLACE(p.notes, 'giriş aidatı', 'yıllık aidat'), 'ilk üyelik', 'yıllık aidat')
    ELSE p.notes
  END,
  reference_number = CASE
    WHEN p.reference_number LIKE 'INITIAL-%' THEN
      REPLACE(p.reference_number, 'INITIAL-', 'YEARLY-')
    WHEN p.reference_number LIKE 'PENDING-%' THEN
      REPLACE(p.reference_number, 'PENDING-', 'YEARLY-')
    ELSE p.reference_number
  END,
  updated_at = NOW()
FROM public.alumni a
WHERE p.user_id = a.user_id
  AND a.is_legacy_member = true
  AND p.amount = 1000;


-- KONTROL: Düzeltme sonrası eski üyelerde 1000 TL kalmış olmamalı
SELECT COUNT(*) AS remaining_wrong_amounts
FROM public.dues_payments p
INNER JOIN public.alumni a ON a.user_id = p.user_id
WHERE a.is_legacy_member = true
  AND p.amount = 1000;
-- Beklenen: 0
