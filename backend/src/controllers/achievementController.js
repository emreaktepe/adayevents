const supabase = require('../config/database');

class AchievementController {
  // Get all achievements
  async getAllAchievements(req, res) {
    try {
      const { data: achievements, error } = await supabase
        .from('achievements')
        .select(`
          *,
          alumni:alumni_id (
            id,
            first_name,
            last_name,
            users:user_id (email)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({
        success: true,
        data: achievements
      });
    } catch (error) {
      console.error('Get all achievements error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch achievements'
      });
    }
  }

  // Get achievement by ID
  async getAchievementById(req, res) {
    try {
      const { id } = req.params;
      
      const { data: achievement, error } = await supabase
        .from('achievements')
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
      if (!achievement) {
        return res.status(404).json({
          success: false,
          error: 'Achievement not found'
        });
      }

      res.json({
        success: true,
        data: achievement
      });
    } catch (error) {
      console.error('Get achievement by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch achievement'
      });
    }
  }

  // Get achievements by alumni ID
  async getAchievementsByAlumniId(req, res) {
    try {
      const { alumniId } = req.params;
      
      const { data: achievements, error } = await supabase
        .from('achievements')
        .select('*')
        .eq('alumni_id', alumniId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({
        success: true,
        data: achievements
      });
    } catch (error) {
      console.error('Get achievements by alumni ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch achievements'
      });
    }
  }

  // Create new achievement
  async createAchievement(req, res) {
    try {
      const userId = req.user.userId;
      
      // Get alumni profile
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni) {
        return res.status(403).json({
          success: false,
          error: 'Alumni profile not found'
        });
      }

      const { data: achievement, error } = await supabase
        .from('achievements')
        .insert({
          ...req.body,
          alumni_id: alumni.id
        })
        .select()
        .single();

      if (error) throw error;

      res.status(201).json({
        success: true,
        data: achievement
      });
    } catch (error) {
      console.error('Create achievement error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to create achievement'
      });
    }
  }

  // Update achievement
  async updateAchievement(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;

      // Get alumni profile
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni) {
        return res.status(403).json({
          success: false,
          error: 'Alumni profile not found'
        });
      }

      // Check if achievement belongs to user
      const { data: existingAchievement, error: checkError } = await supabase
        .from('achievements')
        .select('alumni_id')
        .eq('id', id)
        .single();

      if (checkError || !existingAchievement) {
        return res.status(404).json({
          success: false,
          error: 'Achievement not found'
        });
      }

      if (existingAchievement.alumni_id !== alumni.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to update this achievement'
        });
      }

      const { data: achievement, error } = await supabase
        .from('achievements')
        .update(req.body)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      res.json({
        success: true,
        data: achievement
      });
    } catch (error) {
      console.error('Update achievement error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to update achievement'
      });
    }
  }

  // Delete achievement
  async deleteAchievement(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;

      // Get alumni profile
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (alumniError || !alumni) {
        return res.status(403).json({
          success: false,
          error: 'Alumni profile not found'
        });
      }

      // Check if achievement belongs to user
      const { data: existingAchievement, error: checkError } = await supabase
        .from('achievements')
        .select('alumni_id')
        .eq('id', id)
        .single();

      if (checkError || !existingAchievement) {
        return res.status(404).json({
          success: false,
          error: 'Achievement not found'
        });
      }

      if (existingAchievement.alumni_id !== alumni.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to delete this achievement'
        });
      }

      const { error } = await supabase
        .from('achievements')
        .delete()
        .eq('id', id);

      if (error) throw error;

      res.json({
        success: true,
        message: 'Achievement deleted successfully'
      });
    } catch (error) {
      console.error('Delete achievement error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete achievement'
      });
    }
  }

  // Get featured achievements
  async getFeaturedAchievements(req, res) {
    try {
      const { data: achievements, error } = await supabase
        .from('achievements')
        .select(`
          *,
          alumni:alumni_id (
            id,
            first_name,
            last_name,
            users:user_id (email)
          )
        `)
        .eq('is_featured', true)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({
        success: true,
        data: achievements
      });
    } catch (error) {
      console.error('Get featured achievements error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch featured achievements'
      });
    }
  }

  // Update achievement verification status (admin only)
  async updateVerificationStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user.userId;

      // Check if user is admin
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('role')
        .eq('id', userId)
        .single();

      if (userError || !user || !['admin', 'moderator'].includes(user.role)) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to update verification status'
        });
      }

      const { data: achievement, error } = await supabase
        .from('achievements')
        .update({
          verification_status: status,
          verified_by: userId
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      res.json({
        success: true,
        data: achievement
      });
    } catch (error) {
      console.error('Update verification status error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to update verification status'
      });
    }
  }
}

module.exports = new AchievementController(); 