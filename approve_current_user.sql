-- Check current user's alumni status
SELECT 
    a.id,
    a.user_id,
    a.first_name,
    a.last_name,
    a.admin_approval_status,
    a.onboarding_status,
    u.email
FROM alumni a
JOIN users u ON a.user_id = u.id
WHERE a.user_id = auth.uid();

-- Approve current user for testing (run this after checking the result above)
UPDATE alumni 
SET 
    admin_approval_status = 'approved',
    admin_approval_date = NOW(),
    approved_by = (SELECT id FROM users WHERE role = 'admin' LIMIT 1)
WHERE user_id = auth.uid() 
AND admin_approval_status != 'approved';

-- Verify the update
SELECT 
    a.first_name,
    a.last_name,
    a.admin_approval_status,
    a.admin_approval_date
FROM alumni a
WHERE a.user_id = auth.uid(); 