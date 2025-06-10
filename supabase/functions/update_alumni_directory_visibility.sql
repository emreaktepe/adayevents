-- Function to update alumni directory visibility
-- This function ensures that users can only update their own communication preferences

CREATE OR REPLACE FUNCTION update_alumni_directory_visibility(
    p_alumni_id UUID,
    p_visible BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_current_user_id UUID;
BEGIN
    -- Get current user ID
    v_current_user_id := auth.uid();
    
    -- Verify the alumni record belongs to the current user
    SELECT user_id INTO v_user_id
    FROM public.alumni
    WHERE id = p_alumni_id;
    
    -- Check if user owns this alumni record
    IF v_user_id != v_current_user_id THEN
        RAISE EXCEPTION 'Unauthorized: You can only update your own preferences';
    END IF;
    
    -- Update or insert communication preferences
    INSERT INTO public.communication_preferences (alumni_id, user_id, alumni_directory_visible)
    VALUES (p_alumni_id, v_current_user_id, p_visible)
    ON CONFLICT (alumni_id) 
    DO UPDATE SET 
        alumni_directory_visible = p_visible,
        updated_at = NOW();
    
    RETURN TRUE;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Error updating directory visibility: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_alumni_directory_visibility(UUID, BOOLEAN) TO authenticated;

-- Add comments
COMMENT ON FUNCTION update_alumni_directory_visibility(UUID, BOOLEAN) 
IS 'Updates alumni directory visibility setting with proper authorization checks'; 