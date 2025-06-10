-- graduation-documents bucket'ı için gerekli ayarlar

-- 1. graduation-documents bucket'ının var olup olmadığını kontrol et
SELECT name, public, file_size_limit, allowed_mime_types 
FROM storage.buckets 
WHERE name = 'graduation-documents';

-- 2. Eğer graduation-documents bucket'ı yoksa oluştur
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'graduation-documents',
  'graduation-documents', 
  false, -- Private bucket
  10485760, -- 10MB limit
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Mevcut graduation-documents RLS politikalarını sil
DROP POLICY IF EXISTS "graduation_documents_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "graduation_documents_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "graduation_documents_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "graduation_documents_delete_policy" ON storage.objects;

-- 4. Yeni RLS politikaları oluştur

-- Admin ve ilgili kullanıcı okuma erişimi
CREATE POLICY "graduation_documents_select_policy" ON storage.objects
FOR SELECT USING (
  bucket_id = 'graduation-documents' AND (
    -- Admins can view all documents
    (SELECT role FROM auth.users WHERE id = auth.uid()) = 'admin' OR
    -- Users can view their own documents (path contains their alumni_id)
    auth.uid()::text = ANY(string_to_array(name, '/'))
  )
);

-- Authenticated users belge yükleme erişimi
CREATE POLICY "graduation_documents_insert_policy" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'graduation-documents' AND 
  auth.role() = 'authenticated'
);

-- Users kendi belgelerini güncelleme erişimi
CREATE POLICY "graduation_documents_update_policy" ON storage.objects
FOR UPDATE WITH CHECK (
  bucket_id = 'graduation-documents' AND (
    -- Admins can update all documents
    (SELECT role FROM auth.users WHERE id = auth.uid()) = 'admin' OR
    -- Users can update their own documents
    auth.uid()::text = ANY(string_to_array(name, '/'))
  )
);

-- Users kendi belgelerini silme erişimi
CREATE POLICY "graduation_documents_delete_policy" ON storage.objects
FOR DELETE USING (
  bucket_id = 'graduation-documents' AND (
    -- Admins can delete all documents
    (SELECT role FROM auth.users WHERE id = auth.uid()) = 'admin' OR
    -- Users can delete their own documents
    auth.uid()::text = ANY(string_to_array(name, '/'))
  )
);

-- 5. RLS'yi etkinleştir (zaten etkin olmalı)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 6. Kontrol için bucket ayarlarını görüntüle
SELECT name, public, file_size_limit, allowed_mime_types 
FROM storage.buckets 
WHERE name = 'graduation-documents';

-- 7. Oluşturulan politikaları kontrol et
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'storage' AND tablename = 'objects'
AND policyname LIKE '%graduation_documents%'; 