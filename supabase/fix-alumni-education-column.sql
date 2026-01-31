-- FIX: alumni_education tablosuna is_current kolonu ekle
-- Sorun: column "is_current" of relation "alumni_education" does not exist

-- 1. alumni_education tablosunu kontrol et
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'alumni_education'
ORDER BY ordinal_position;

-- 2. is_current kolonu var mı kontrol et
SELECT EXISTS (
  SELECT 1 
  FROM information_schema.columns 
  WHERE table_name = 'alumni_education' 
  AND column_name = 'is_current'
) as is_current_exists;

-- 3. Eğer yoksa ekle (varsayılan: true)
ALTER TABLE alumni_education 
ADD COLUMN IF NOT EXISTS is_current BOOLEAN DEFAULT true;

-- 4. Mevcut kayıtları güncelle (hepsi current olsun)
UPDATE alumni_education 
SET is_current = true 
WHERE is_current IS NULL;

-- 5. Verify: Kolonu kontrol et
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'alumni_education'
AND column_name = 'is_current';

-- 6. Test: alumni tablosunu güncellemeyi dene
-- UPDATE alumni
-- SET admin_approval_status = 'approved',
--     membership_status = 'active',
--     membership_type = 'regular',
--     admin_approval_date = NOW()
-- WHERE id = 'a190c2e6-b414-4dc0-bed8-6fb411e18b72';

