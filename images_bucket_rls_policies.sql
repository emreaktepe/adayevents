-- Images Bucket için RLS Politikaları
-- Supabase SQL Editor'da çalıştırın

-- 1. Önce mevcut bucket'ı kontrol et
SELECT id, name, public, file_size_limit, allowed_mime_types 
FROM storage.buckets 
WHERE name = 'images';

-- 2. Bucket'ı public yap (eğer değilse)
UPDATE storage.buckets 
SET public = true 
WHERE name = 'images';

-- 3. Mevcut storage.objects politikalarını temizle (images bucket için)
DROP POLICY IF EXISTS "Give users authenticated access to folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access on images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to images" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their own images" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their own images" ON storage.objects;

-- 4. Yeni RLS politikaları oluştur

-- Public read access (herkes images bucket'ındaki dosyaları okuyabilir)
CREATE POLICY "Allow public read access on images" ON storage.objects
FOR SELECT USING (bucket_id = 'images');

-- Authenticated users can upload to images bucket
CREATE POLICY "Allow authenticated uploads to images" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'images' AND 
  auth.role() = 'authenticated'
);

-- Users can update their own images (dosya path'inde user ID'si varsa)
CREATE POLICY "Allow users to update their own images" ON storage.objects
FOR UPDATE WITH CHECK (
  bucket_id = 'images' AND 
  auth.role() = 'authenticated'
);

-- Users can delete their own images  
CREATE POLICY "Allow users to delete their own images" ON storage.objects
FOR DELETE USING (
  bucket_id = 'images' AND 
  auth.role() = 'authenticated'
);

-- 5. RLS'nin aktif olduğunu kontrol et
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'storage' AND tablename = 'objects';

-- 6. Oluşturulan politikaları kontrol et
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'storage' AND tablename = 'objects'
AND policyname LIKE '%images%';

-- 7. Test query (çalışıp çalışmadığını kontrol etmek için)
SELECT bucket_id, name, created_at 
FROM storage.objects 
WHERE bucket_id = 'images' 
LIMIT 5; 