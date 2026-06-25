-- Eski üye / DERBİS takibi için yeni alanlar
-- =============================================================================
-- 1) `is_legacy_member`     : true  → Sisteme excel ile aktarılmış mevcut üye.
--                                       Giriş aidatından muaf, yıllık 500 TL öder.
--                              false → Onboarding ile katılan yeni üye.
--                                       İlk yıl 1000 TL giriş, sonraki yıllar 500 TL.
-- 2) `derbis_registered`    : DERBİS (Dernekler Bilgi Sistemi) kayıt durumu.
--                              true  → Kayıt yapıldı.
--                              false → Yapılmadı (yasal 2 ay süresi sayılır).
-- 3) `derbis_registered_at` : Kaydın yapıldığı tarih (audit/iz sürmek için).
-- 4) `derbis_notes`         : Admin notu (opsiyonel).
-- =============================================================================

ALTER TABLE public.alumni
  ADD COLUMN IF NOT EXISTS is_legacy_member     boolean      NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS derbis_registered    boolean      NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS derbis_registered_at timestamptz,
  ADD COLUMN IF NOT EXISTS derbis_notes         text;

CREATE INDEX IF NOT EXISTS idx_alumni_is_legacy_member
  ON public.alumni (is_legacy_member);

CREATE INDEX IF NOT EXISTS idx_alumni_derbis_registered
  ON public.alumni (derbis_registered);


-- =============================================================================
-- TOPLU GÜNCELLEME: Excel ile içeri aktarılmış mevcut üyeler
-- -----------------------------------------------------------------------------
-- Kural:
--   - `onboarding_completed_at IS NULL` (portal onboarding sürecinden geçmemiş)
--   - `admin_approval_status = 'approved'`
-- => Bu kayıtlar 1260 mevcut üye olarak işaretlenir:
--    * is_legacy_member  = true   (giriş aidatı muafiyeti)
--    * derbis_registered = true   (zaten DERBİS'te kayıtlı resmi üyeler)
--    * derbis_registered_at = created_at (geçmiş tarih referans alınır)
-- =============================================================================

-- Önce DOĞRULAMA sorgusu — kaç kişi etkilenecek görmek için.
-- Beklenen: ~1260 kayıt.
SELECT COUNT(*) AS legacy_member_candidate_count
FROM public.alumni
WHERE onboarding_completed_at IS NULL
  AND admin_approval_status = 'approved';


-- TOPLU İŞARETLEME
UPDATE public.alumni
SET
  is_legacy_member     = true,
  derbis_registered    = true,
  derbis_registered_at = COALESCE(derbis_registered_at, created_at),
  derbis_notes         = COALESCE(
                           derbis_notes,
                           'Sisteme aktarılmış mevcut üye - DERBİS kaydı mevcut'
                         ),
  updated_at           = NOW()
WHERE onboarding_completed_at IS NULL
  AND admin_approval_status = 'approved'
  AND is_legacy_member = false;


-- =============================================================================
-- KONTROL SORGULARI
-- =============================================================================

-- 1) Eski üye olarak işaretlenen toplam kayıt
SELECT COUNT(*) AS legacy_member_count
FROM public.alumni
WHERE is_legacy_member = true;

-- 2) DERBİS kaydı yapılmamış (yeni) onaylanmış üyeler — geri sayım bunlar için işler
SELECT
  member_id,
  first_name,
  last_name,
  admin_approval_date,
  derbis_registered,
  (admin_approval_date::date + INTERVAL '2 months')::date AS derbis_deadline
FROM public.alumni
WHERE admin_approval_status = 'approved'
  AND derbis_registered = false
ORDER BY admin_approval_date ASC NULLS LAST
LIMIT 50;
