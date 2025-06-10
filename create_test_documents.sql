-- Create test documents for BM250005 user

-- First document: Membership Form
WITH alumni_info AS (
  SELECT id, member_id, first_name, last_name 
  FROM alumni 
  WHERE member_id = 'BM250005'
  LIMIT 1
)
INSERT INTO application_documents (
  alumni_id,
  document_type,
  document_name,
  file_path,
  file_size,
  mime_type,
  upload_date,
  verification_status,
  is_required
)
SELECT 
  alumni_info.id,
  'membershipForm',
  'Bilgi Mezun Üyelik Formu.pdf',
  alumni_info.member_id || '/Bilgi Mezun Üyelik Formu.pdf',
  147000,
  'application/pdf',
  NOW() - INTERVAL '2 days',
  'pending',
  true
FROM alumni_info
WHERE alumni_info.id IS NOT NULL;

-- Second document: Diploma Document
WITH alumni_info AS (
  SELECT id, member_id, first_name, last_name 
  FROM alumni 
  WHERE member_id = 'BM250005'
  LIMIT 1
)
INSERT INTO application_documents (
  alumni_id,
  document_type,
  document_name,
  file_path,
  file_size,
  mime_type,
  upload_date,
  verification_status,
  is_required
)
SELECT 
  alumni_info.id,
  'diplomaDocument',
  '38581294044_Mezun_MIS.pdf',
  alumni_info.member_id || '/38581294044_Mezun_MIS.pdf',
  250000,
  'application/pdf',
  NOW() - INTERVAL '1 day',
  'pending',
  true
FROM alumni_info
WHERE alumni_info.id IS NOT NULL;

-- Check inserted documents
SELECT 
    ad.id,
    ad.alumni_id,
    ad.document_type,
    ad.document_name,
    ad.file_path,
    ad.verification_status,
    a.member_id,
    a.first_name,
    a.last_name
FROM application_documents ad
LEFT JOIN alumni a ON ad.alumni_id = a.id
WHERE a.member_id = 'BM250005'
ORDER BY ad.upload_date DESC; 