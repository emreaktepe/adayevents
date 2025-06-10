const supabase = require('../config/database');
const { profileCompletionSteps } = require('../config/onboarding_steps');

class ProfileCompletionStepController {
  // Get all onboarding steps
  async getAllOnboardingSteps(req, res) {
    try {
      const { data: steps, error } = await supabase
        .from('onboarding_steps')
        .select(`
          *,
          alumni:alumni_id (
            id,
            first_name,
            last_name,
            users:user_id (email)
          )
        `)
        .order('step_order', { ascending: true });

      if (error) throw error;

      res.json({
        success: true,
        data: steps
      });
    } catch (error) {
      console.error('Get all onboarding steps error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch onboarding steps'
      });
    }
  }

  // Get onboarding step by ID
  async getOnboardingStepById(req, res) {
    try {
      const { id } = req.params;
      
      const { data: step, error } = await supabase
        .from('onboarding_steps')
        .select(`
          *,
          alumni:alumni_id (
            id,
            first_name,
            last_name,
            users:user_id (email)
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      if (!step) {
        return res.status(404).json({
          success: false,
          error: 'Onboarding step not found'
        });
      }

      res.json({
        success: true,
        data: step
      });
    } catch (error) {
      console.error('Get onboarding step by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch onboarding step'
      });
    }
  }

  // Get onboarding steps by alumni ID
  async getOnboardingStepsByAlumniId(req, res) {
    try {
      const { alumniId } = req.params;
      
      const { data: steps, error } = await supabase
        .from('onboarding_steps')
        .select('*')
        .eq('alumni_id', alumniId)
        .order('step_order', { ascending: true });

      if (error) throw error;

      res.json({
        success: true,
        data: steps
      });
    } catch (error) {
      console.error('Get onboarding steps by alumni ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch onboarding steps'
      });
    }
  }

  // Create onboarding step
  async createOnboardingStep(req, res) {
    try {
      const { alumni_id, step_name, step_order, is_required } = req.body;

      const { data: step, error } = await supabase
        .from('onboarding_steps')
        .insert({
          alumni_id,
          step_name,
          step_order,
          is_required,
          is_completed: false
        })
        .select()
        .single();

      if (error) throw error;

      res.status(201).json({
        success: true,
        data: step
      });
    } catch (error) {
      console.error('Create onboarding step error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create onboarding step'
      });
    }
  }

  // Update onboarding step
  async updateOnboardingStep(req, res) {
    try {
      const { id } = req.params;
      const { step_name, step_order, is_required, is_completed } = req.body;

      // Check if step exists
      const { data: existingStep, error: checkError } = await supabase
        .from('onboarding_steps')
        .select('id, is_completed')
        .eq('id', id)
        .single();

      if (checkError || !existingStep) {
        return res.status(404).json({
          success: false,
          error: 'Onboarding step not found'
        });
      }

      const updateData = {
        step_name,
        step_order,
        is_required,
        is_completed
      };

      // Add completed_at if step is being completed
      if (is_completed && !existingStep.is_completed) {
        updateData.completed_at = new Date().toISOString();
      }

      const { data: step, error } = await supabase
        .from('onboarding_steps')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      res.json({
        success: true,
        data: step
      });
    } catch (error) {
      console.error('Update onboarding step error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update onboarding step'
      });
    }
  }

  // Delete onboarding step
  async deleteOnboardingStep(req, res) {
    try {
      const { id } = req.params;

      const { data: existingStep, error: checkError } = await supabase
        .from('onboarding_steps')
        .select('id')
        .eq('id', id)
        .single();

      if (checkError || !existingStep) {
        return res.status(404).json({
          success: false,
          error: 'Onboarding step not found'
        });
      }

      const { error } = await supabase
        .from('onboarding_steps')
        .delete()
        .eq('id', id);

      if (error) throw error;

      res.json({
        success: true,
        message: 'Onboarding step deleted successfully'
      });
    } catch (error) {
      console.error('Delete onboarding step error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete onboarding step'
      });
    }
  }

  // Get onboarding progress
  async getOnboardingProgress(req, res) {
    try {
      const { alumniId } = req.params;

      const { count: totalSteps, error: totalError } = await supabase
        .from('onboarding_steps')
        .select('*', { count: 'exact', head: true })
        .eq('alumni_id', alumniId);

      if (totalError) throw totalError;

      const { count: completedSteps, error: completedError } = await supabase
        .from('onboarding_steps')
        .select('*', { count: 'exact', head: true })
        .eq('alumni_id', alumniId)
        .eq('is_completed', true);

      if (completedError) throw completedError;

      const progress = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;

      res.json({
        success: true,
        data: {
          totalSteps,
          completedSteps,
          progress: Math.round(progress)
        }
      });
    } catch (error) {
      console.error('Get onboarding progress error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get onboarding progress'
      });
    }
  }

  // Complete onboarding process
  async completeOnboarding(req, res) {
    try {
      const { alumni_id } = req.body;

      // Update all required steps to completed
      const { error: stepsError } = await supabase
        .from('onboarding_steps')
        .update({
          is_completed: true,
          completed_at: new Date().toISOString()
        })
        .eq('alumni_id', alumni_id)
        .eq('is_required', true);

      if (stepsError) throw stepsError;

      // Update alumni onboarding and approval status
      const { error: alumniError } = await supabase
        .from('alumni')
        .update({
          onboarding_status: 'completed',
          onboarding_completed_at: new Date().toISOString(),
          admin_approval_status: 'pending',
          membership_status: 'pending'
        })
        .eq('id', alumni_id);

      if (alumniError) throw alumniError;

      res.json({
        success: true,
        message: 'Onboarding completed successfully',
        status: 'pending_approval'
      });
    } catch (error) {
      console.error('Complete onboarding error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete onboarding'
      });
    }
  }
}

module.exports = new ProfileCompletionStepController(); 