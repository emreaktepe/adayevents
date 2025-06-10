-- Manual fix for RLS policies - Run this in Supabase Dashboard SQL Editor
-- Problem: Functions reference user_profiles and alumni_members tables that don't exist

-- Drop and recreate helper functions with correct table references
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS is_alumni() CASCADE;

-- Create admin check function using users table role field
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create alumni check function using alumni table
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

-- Recreate job_postings policies
DROP POLICY IF EXISTS "job_postings_select_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_update_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_delete_policy" ON job_postings;

-- SELECT: Everyone can see active approved jobs, alumni can see their own
CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid()) OR
    (status = 'active' AND admin_approved_by IS NOT NULL)
  );

-- INSERT: Only alumni can create job postings
CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    is_alumni() AND posted_by = auth.uid()
  );

-- UPDATE: Alumni can update their own, admins can update all
CREATE POLICY "job_postings_update_policy" ON job_postings
  FOR UPDATE USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid())
  );

-- DELETE: Alumni can delete their own, admins can delete all
CREATE POLICY "job_postings_delete_policy" ON job_postings
  FOR DELETE USING (
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid())
  );

-- RLS for job_applications table
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;

-- Drop existing job_applications policies first
DROP POLICY IF EXISTS "job_applications_select_policy" ON job_applications;
DROP POLICY IF EXISTS "job_applications_insert_policy" ON job_applications;
DROP POLICY IF EXISTS "job_applications_update_policy" ON job_applications;
DROP POLICY IF EXISTS "job_applications_delete_policy" ON job_applications;

-- Everyone can view applications for public jobs, users can see their own applications
CREATE POLICY "job_applications_select_policy" ON job_applications
  FOR SELECT USING (
    is_admin() OR
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM job_postings WHERE id = job_id AND posted_by = auth.uid())
  );

-- Authenticated users can apply to jobs
CREATE POLICY "job_applications_insert_policy" ON job_applications
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND user_id = auth.uid()
  );

-- Users can update their own applications, job posters can update applications to their jobs
CREATE POLICY "job_applications_update_policy" ON job_applications
  FOR UPDATE USING (
    is_admin() OR
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM job_postings WHERE id = job_id AND posted_by = auth.uid())
  );

-- Grant permissions
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON job_postings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON job_applications TO authenticated; 