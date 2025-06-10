-- Add CV file path column to job_applications table
ALTER TABLE job_applications 
ADD COLUMN cv_file_path TEXT;

-- Add comment for the new column
COMMENT ON COLUMN job_applications.cv_file_path IS 'Path to CV file in Supabase storage bucket';
