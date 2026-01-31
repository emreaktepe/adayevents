-- FIX: alumni_education tablosuna updated_at kolonu ekle
-- Sorun: column "updated_at" of relation "alumni_education" does not exist
-- Trigger: sync_alumni_education_on_approval() bu kolonu kullanıyor

-- 1. alumni_education tablosunun tüm kolonlarını listele
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'alumni_education'
ORDER BY ordinal_position;

-- 2. updated_at kolonu var mı kontrol et
SELECT EXISTS (
  SELECT 1 
  FROM information_schema.columns 
  WHERE table_name = 'alumni_education' 
  AND column_name = 'updated_at'
) as updated_at_exists;

-- 3. Eğer yoksa updated_at kolonunu ekle
ALTER TABLE alumni_education 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 4. Mevcut kayıtları güncelle (created_at ile aynı değer)
UPDATE alumni_education 
SET updated_at = COALESCE(created_at, NOW())
WHERE updated_at IS NULL;

-- 5. Verify: Kolonları kontrol et
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'alumni_education'
AND column_name IN ('is_current', 'updated_at', 'created_at')
ORDER BY column_name;

-- 6. Test: Şimdi alumni update çalışmalı
UPDATE alumni
SET admin_approval_status = 'approved',
    membership_status = 'active',
    membership_type = 'regular',
    admin_approval_date = NOW()
WHERE id = 'a190c2e6-b414-4dc0-bed8-6fb411e18b72';

-- Beklenen: UPDATE 1 (başarılı)

