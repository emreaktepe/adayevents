-- Güvenli Storage Bucket Düzeltmesi (Supabase Dashboard için)

-- 1. Images bucket'ını kontrol et
SELECT * FROM storage.buckets WHERE name = 'images';

-- 2. Eğer bucket yoksa oluştur (sadece bucket, RLS politikaları manuel)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'images',
  'images', 
  true,
  10485760, -- 10MB limit  
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']; 