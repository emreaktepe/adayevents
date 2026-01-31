-- TEMPORARY: Disable RLS on alumni table for testing
-- ⚠️ WARNING: This removes security! Only for debugging!

ALTER TABLE alumni DISABLE ROW LEVEL SECURITY;

-- Check if it worked
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'alumni';

-- To re-enable later, run:
-- ALTER TABLE alumni ENABLE ROW LEVEL SECURITY;

