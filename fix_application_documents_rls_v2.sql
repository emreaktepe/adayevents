-- Application Documents table için basitleştirilmiş RLS politikaları
-- auth.users tablosuna erişim sorunu çözümü

-- 1. Mevcut politikaları sil
DROP POLICY IF EXISTS "Users can view their own application documents" ON public.application_documents;
DROP POLICY IF EXISTS "Users can manage their own application documents" ON public.application_documents;
DROP POLICY IF EXISTS "application_documents_select_policy" ON public.application_documents;
DROP POLICY IF EXISTS "application_documents_insert_policy" ON public.application_documents;
DROP POLICY IF EXISTS "application_documents_update_policy" ON public.application_documents;
DROP POLICY IF EXISTS "application_documents_delete_policy" ON public.application_documents;

-- 2. RLS'yi etkinleştir
ALTER TABLE public.application_documents ENABLE ROW LEVEL SECURITY;

-- 3. Basitleştirilmiş politikalar oluştur

-- SELECT policy: Authenticated users can view documents for their own alumni records
CREATE POLICY "application_documents_select_policy" ON public.application_documents
FOR SELECT USING (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM public.alumni a 
    WHERE a.id = application_documents.alumni_id 
    AND a.user_id = auth.uid()
  )
);

-- INSERT policy: Authenticated users can upload documents for their own alumni records
CREATE POLICY "application_documents_insert_policy" ON public.application_documents
FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM public.alumni a 
    WHERE a.id = application_documents.alumni_id 
    AND a.user_id = auth.uid()
  )
);

-- UPDATE policy: Users can update documents for their own alumni records
CREATE POLICY "application_documents_update_policy" ON public.application_documents
FOR UPDATE USING (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM public.alumni a 
    WHERE a.id = application_documents.alumni_id 
    AND a.user_id = auth.uid()
  )
);

-- DELETE policy: Users can delete documents for their own alumni records
CREATE POLICY "application_documents_delete_policy" ON public.application_documents
FOR DELETE USING (
  auth.role() = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM public.alumni a 
    WHERE a.id = application_documents.alumni_id 
    AND a.user_id = auth.uid()
  )
);

-- 4. Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.application_documents TO authenticated;

-- 5. Kontrol için mevcut politikaları listele
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'application_documents'; 