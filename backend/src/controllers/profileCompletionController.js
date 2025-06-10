const supabase = require('../config/database');
const { profileCompletionSteps } = require('../config/onboarding_steps');

class ProfileCompletionController {
  // Get available profile completion steps
  async getAvailableSteps(req, res) {
    try {
      const userId = req.user.userId;

      // Check if user is approved alumni
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id, admin_approval_status, membership_status')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni || alumni.admin_approval_status !== 'approved') {
        return res.status(403).json({
          success: false,
          error: 'Profile completion is only available for approved members'
        });
      }

      res.json({
        success: true,
        data: profileCompletionSteps
      });

    } catch (error) {
      console.error('Get available steps error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch profile completion steps'
      });
    }
  }

  // Complete a profile step
  async completeStep(req, res) {
    try {
      const { stepId } = req.params;
      const { data } = req.body;
      const userId = req.user.userId;

      // Get alumni profile
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id, admin_approval_status')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni || alumni.admin_approval_status !== 'approved') {
        return res.status(403).json({
          success: false,
          error: 'Profile completion is only available for approved members'
        });
      }

      // Find the step configuration
      const stepConfig = profileCompletionSteps.find(step => step.id === stepId);
      if (!stepConfig) {
        return res.status(404).json({
          success: false,
          error: 'Profile completion step not found'
        });
      }

      // Create or update the step record
      const { data: existingStep } = await supabase
        .from('onboarding_steps')
        .select('id')
        .eq('alumni_id', alumni.id)
        .eq('step_name', stepConfig.step_name)
        .single();

      let stepRecord;
      if (existingStep) {
        // Update existing step
        const { data: updated, error: updateError } = await supabase
          .from('onboarding_steps')
          .update({
            is_completed: true,
            completed_at: new Date().toISOString(),
            data: data || {}
          })
          .eq('id', existingStep.id)
          .select()
          .single();

        if (updateError) throw updateError;
        stepRecord = updated;
      } else {
        // Create new step
        const { data: created, error: createError } = await supabase
          .from('onboarding_steps')
          .insert({
            alumni_id: alumni.id,
            step_name: stepConfig.step_name,
            step_order: stepConfig.step_order,
            is_required: false,
            is_completed: true,
            completed_at: new Date().toISOString(),
            data: data || {}
          })
          .select()
          .single();

        if (createError) throw createError;
        stepRecord = created;
      }

      // Update alumni profile completion percentage
      await this.updateProfileCompletionPercentage(alumni.id);

      res.json({
        success: true,
        message: `${stepConfig.step_name} completed successfully`,
        data: {
          step: stepRecord,
          points_earned: stepConfig.completion_points
        }
      });

    } catch (error) {
      console.error('Complete step error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete profile step'
      });
    }
  }

  // Update specific profile fields
  async updateProfileData(req, res) {
    try {
      const { stepId } = req.params;
      const updateData = req.body;
      const userId = req.user.userId;

      // Get alumni profile
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id, admin_approval_status')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni || alumni.admin_approval_status !== 'approved') {
        return res.status(403).json({
          success: false,
          error: 'Profile updates are only available for approved members'
        });
      }

      // Find the step configuration
      const stepConfig = profileCompletionSteps.find(step => step.id === stepId);
      if (!stepConfig) {
        return res.status(404).json({
          success: false,
          error: 'Profile completion step not found'
        });
      }

      // Filter update data to only include fields for this step
      const allowedFields = stepConfig.fields;
      const filteredData = {};
      
      Object.keys(updateData).forEach(key => {
        if (allowedFields.includes(key)) {
          filteredData[key] = updateData[key];
        }
      });

      if (Object.keys(filteredData).length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No valid fields provided for update'
        });
      }

      // Update alumni profile
      const { data: updatedAlumni, error: updateError } = await supabase
        .from('alumni')
        .update({
          ...filteredData,
          updated_at: new Date().toISOString()
        })
        .eq('id', alumni.id)
        .select()
        .single();

      if (updateError) throw updateError;

      // Update profile completion percentage
      await this.updateProfileCompletionPercentage(alumni.id);

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedAlumni
      });

    } catch (error) {
      console.error('Update profile data error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update profile data'
      });
    }
  }

  // Helper method to calculate and update profile completion percentage
  async updateProfileCompletionPercentage(alumniId) {
    try {
      // Get alumni data
      const { data: alumni } = await supabase
        .from('alumni')
        .select('*')
        .eq('id', alumniId)
        .single();

      if (!alumni) return;

      // Base completion from onboarding (30%)
      let completionPercentage = 30;

      // Get completed optional steps
      const { data: completedSteps } = await supabase
        .from('onboarding_steps')
        .select('step_name')
        .eq('alumni_id', alumniId)
        .eq('is_completed', true);

      // Calculate points from completed steps (max 70% additional)
      const completedStepNames = completedSteps?.map(step => step.step_name) || [];
      const totalOptionalPoints = profileCompletionSteps.reduce((sum, step) => sum + step.completion_points, 0);
      const earnedPoints = profileCompletionSteps
        .filter(step => completedStepNames.includes(step.step_name))
        .reduce((sum, step) => sum + step.completion_points, 0);

      const optionalPercentage = (earnedPoints / totalOptionalPoints) * 70; // Max 70% from optional steps
      completionPercentage = Math.min(100, completionPercentage + optionalPercentage);

      // Update alumni record
      await supabase
        .from('alumni')
        .update({ profile_completion_percentage: Math.round(completionPercentage) })
        .eq('id', alumniId);

    } catch (error) {
      console.error('Update profile completion percentage error:', error);
    }
  }

  // Get profile completion statistics
  async getCompletionStats(req, res) {
    try {
      const userId = req.user.userId;

      // Get alumni profile
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id, profile_completion_percentage, admin_approval_status')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni) {
        return res.status(404).json({
          success: false,
          error: 'Alumni profile not found'
        });
      }

      if (alumni.admin_approval_status !== 'approved') {
        return res.status(403).json({
          success: false,
          error: 'Profile completion is only available for approved members'
        });
      }

      // Get completed steps
      const { data: completedSteps } = await supabase
        .from('onboarding_steps')
        .select('step_name, completed_at')
        .eq('alumni_id', alumni.id)
        .eq('is_completed', true);

      const completedStepNames = completedSteps?.map(step => step.step_name) || [];
      const totalSteps = profileCompletionSteps.length;
      const completedCount = completedStepNames.length;

      const totalPoints = profileCompletionSteps.reduce((sum, step) => sum + step.completion_points, 0);
      const earnedPoints = profileCompletionSteps
        .filter(step => completedStepNames.includes(step.step_name))
        .reduce((sum, step) => sum + step.completion_points, 0);

      res.json({
        success: true,
        data: {
          overall_completion: alumni.profile_completion_percentage,
          optional_steps: {
            total: totalSteps,
            completed: completedCount,
            percentage: Math.round((completedCount / totalSteps) * 100)
          },
          points: {
            total: totalPoints,
            earned: earnedPoints,
            percentage: Math.round((earnedPoints / totalPoints) * 100)
          },
          recently_completed: completedSteps?.slice(-3) || []
        }
      });

    } catch (error) {
      console.error('Get completion stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch completion statistics'
      });
    }
  }
}

module.exports = new ProfileCompletionController(); 