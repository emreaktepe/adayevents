-- graduation-documents bucket'ını oluştur ve basit storage politikaları kur

-- 1. graduation-documents bucket'ının var olup olmadığını kontrol et
SELECT name, public, file_size_limit, allowed_mime_types 
FROM storage.buckets 
WHERE name = 'graduation-documents';

-- 2. Eğer graduation-documents bucket'ı yoksa oluştur
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'graduation-documents',
  'graduation-documents', 
  false, -- Private bucket (sadece authenticated users)
  10485760, -- 10MB limit
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Mevcut storage.objects politikalarını sil (graduation-documents için)
DROP POLICY IF EXISTS "graduation_documents_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "graduation_documents_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "graduation_documents_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "graduation_documents_delete_policy" ON storage.objects;

-- 4. Basit storage politikaları oluştur

-- SELECT: Authenticated users can view graduation documents
CREATE POLICY "graduation_documents_select_policy" ON storage.objects
FOR SELECT USING (
  bucket_id = 'graduation-documents' AND 
  auth.role() = 'authenticated'
);

-- INSERT: Authenticated users can upload graduation documents
CREATE POLICY "graduation_documents_insert_policy" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'graduation-documents' AND 
  auth.role() = 'authenticated'
);

-- UPDATE: Authenticated users can update graduation documents
CREATE POLICY "graduation_documents_update_policy" ON storage.objects
FOR UPDATE WITH CHECK (
  bucket_id = 'graduation-documents' AND 
  auth.role() = 'authenticated'
);

-- DELETE: Authenticated users can delete graduation documents
CREATE POLICY "graduation_documents_delete_policy" ON storage.objects
FOR DELETE USING (
  bucket_id = 'graduation-documents' AND 
  auth.role() = 'authenticated'
);

-- 5. RLS'yi etkinleştir (zaten etkin olmalı)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 6. Kontrol için bucket ayarlarını görüntüle
SELECT name, public, file_size_limit, allowed_mime_types 
FROM storage.buckets 
WHERE name = 'graduation-documents';

-- 7. Oluşturulan storage politikalarını kontrol et
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'storage' AND tablename = 'objects'
AND policyname LIKE '%graduation_documents%'; 