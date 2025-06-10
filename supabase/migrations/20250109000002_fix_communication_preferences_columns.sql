-- Fix communication_preferences table - add missing columns
-- Date: 2025-01-09
-- Description: Add missing user_id column and other required fields

-- Add user_id column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'communication_preferences' AND column_name = 'user_id') THEN
        ALTER TABLE public.communication_preferences 
        ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        -- Update existing records to set user_id from alumni table
        UPDATE public.communication_preferences cp
        SET user_id = a.user_id
        FROM public.alumni a
        WHERE cp.alumni_id = a.id;
        
        RAISE NOTICE 'user_id column added to communication_preferences table';
    ELSE
        RAISE NOTICE 'user_id column already exists in communication_preferences table';
    END IF;
END $$;

-- Add other missing columns if they don't exist
DO $$ 
BEGIN
    -- Add profile_search_visible
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'communication_preferences' AND column_name = 'profile_search_visible') THEN
        ALTER TABLE public.communication_preferences 
        ADD COLUMN profile_search_visible BOOLEAN DEFAULT TRUE;
        RAISE NOTICE 'profile_search_visible column added';
    END IF;
    
    -- Add mentor_requests_enabled
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'communication_preferences' AND column_name = 'mentor_requests_enabled') THEN
        ALTER TABLE public.communication_preferences 
        ADD COLUMN mentor_requests_enabled BOOLEAN DEFAULT TRUE;
        RAISE NOTICE 'mentor_requests_enabled column added';
    END IF;
    
    -- Add job_recommendations
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'communication_preferences' AND column_name = 'job_recommendations') THEN
        ALTER TABLE public.communication_preferences 
        ADD COLUMN job_recommendations BOOLEAN DEFAULT TRUE;
        RAISE NOTICE 'job_recommendations column added';
    END IF;
    
    -- Add consent_date
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'communication_preferences' AND column_name = 'consent_date') THEN
        ALTER TABLE public.communication_preferences 
        ADD COLUMN consent_date TIMESTAMPTZ DEFAULT NOW();
        RAISE NOTICE 'consent_date column added';
    END IF;
END $$;

-- Create missing indexes
CREATE INDEX IF NOT EXISTS idx_communication_preferences_user_id ON public.communication_preferences(user_id);

-- Verify all columns exist
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'communication_preferences'
ORDER BY ordinal_position; 