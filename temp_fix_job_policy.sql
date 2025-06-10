-- Temporary fix for job posting RLS policy
-- This allows any authenticated user to create job postings (for development)

-- Drop current policy
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;

-- Create relaxed policy for development
CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND posted_by = auth.uid()
  );

-- Also update alumni function to be less strict
DROP FUNCTION IF EXISTS is_alumni() CASCADE;

CREATE OR REPLACE FUNCTION is_alumni()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM alumni 
    WHERE user_id = auth.uid()
    -- Removed admin_approval_status check for development
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the select policy with updated function
DROP POLICY IF EXISTS "job_postings_select_policy" ON job_postings;

CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid()) OR
    (status = 'active')  -- Removed admin approval requirement for viewing
  );

GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated; 