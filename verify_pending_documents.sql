-- Auto-verify all pending documents (for development)
UPDATE application_documents 
SET 
  verification_status = 'verified',
  verified_at = NOW(),
  verified_by = (SELECT id FROM users WHERE role = 'admin' LIMIT 1)
WHERE verification_status = 'pending'; 