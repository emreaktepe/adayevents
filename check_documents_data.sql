-- Check application documents data
SELECT 
    ad.id,
    ad.alumni_id,
    ad.document_type,
    ad.document_name,
    ad.verification_status,
    ad.upload_date,
    a.member_id,
    a.first_name,
    a.last_name
FROM application_documents ad
LEFT JOIN alumni a ON ad.alumni_id = a.id
ORDER BY ad.upload_date DESC
LIMIT 10;

-- Check for specific alumni (BM250005)
SELECT 
    ad.*,
    a.member_id,
    a.first_name,
    a.last_name
FROM application_documents ad
LEFT JOIN alumni a ON ad.alumni_id = a.id
WHERE a.member_id = 'BM250005';

-- Count documents by verification status
SELECT 
    verification_status,
    COUNT(*) as count
FROM application_documents 
GROUP BY verification_status; 