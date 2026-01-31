-- Profil fotoğrafı ve üye numarası görünürlük alanlarını ekle
-- Supabase SQL Editor'da çalıştırın

-- profile_photo_visible alanını ekle (varsayılan: true - fotoğraf varsayılan görünür)
ALTER TABLE communication_preferences 
ADD COLUMN IF NOT EXISTS profile_photo_visible BOOLEAN DEFAULT true;

-- member_id_visible alanını ekle (varsayılan: false - numara varsayılan gizli)
ALTER TABLE communication_preferences 
ADD COLUMN IF NOT EXISTS member_id_visible BOOLEAN DEFAULT false;

-- Mevcut kayıtları güncelle
UPDATE communication_preferences 
SET profile_photo_visible = true 
WHERE profile_photo_visible IS NULL;

UPDATE communication_preferences 
SET member_id_visible = false 
WHERE member_id_visible IS NULL;

-- Yorum: Bu alanlar mezun kütüphanesinde görünürlüğü kontrol eder
-- profile_photo_visible: true ise profil fotoğrafı görünür
-- member_id_visible: true ise üye numarası (BM250001) görünür
