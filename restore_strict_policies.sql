-- Restore strict RLS policies (only approved alumni can create/manage jobs)

-- Drop and recreate is_alumni function with strict approval check
DROP FUNCTION IF EXISTS is_alumni() CASCADE;

CREATE OR REPLACE FUNCTION is_alumni()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM alumni 
    WHERE user_id = auth.uid() 
    AND admin_approval_status = 'approved'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate strict job posting policies
DROP POLICY IF EXISTS "job_postings_select_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_update_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_delete_policy" ON job_postings;

-- SELECT: Only approved alumni can see their own, everyone can see active approved jobs
CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid()) OR
    (status = 'active' AND admin_approved_by IS NOT NULL)
  );

-- INSERT: Only approved alumni can create job postings
CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    is_alumni() AND posted_by = auth.uid()
  );

-- UPDATE: Only approved alumni can update their own jobs, admins can update all
CREATE POLICY "job_postings_update_policy" ON job_postings
  FOR UPDATE USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid())
  );

-- DELETE: Only approved alumni can delete their own jobs, admins can delete all
CREATE POLICY "job_postings_delete_policy" ON job_postings
  FOR DELETE USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid())
  );

GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated; 