-- Görünürlük alanları: communication_preferences tablosuna ekle
-- Supabase SQL Editor'da bu script'i çalıştırın (bir kez yeterli).

-- 1) Eski alanı kaldır (varsa)
ALTER TABLE communication_preferences 
DROP COLUMN IF EXISTS member_id_visible;

-- 2) Profil fotoğrafı görünürlüğü (varsayılan: true)
ALTER TABLE communication_preferences 
ADD COLUMN IF NOT EXISTS profile_photo_visible BOOLEAN DEFAULT true;

-- 3) Cep telefonu görünürlüğü (varsayılan: false)
ALTER TABLE communication_preferences 
ADD COLUMN IF NOT EXISTS phone_number_visible BOOLEAN DEFAULT false;

-- 4) Mevcut kayıtları güncelle
UPDATE communication_preferences 
SET profile_photo_visible = COALESCE(profile_photo_visible, true) 
WHERE profile_photo_visible IS NULL;

UPDATE communication_preferences 
SET phone_number_visible = COALESCE(phone_number_visible, false) 
WHERE phone_number_visible IS NULL;
