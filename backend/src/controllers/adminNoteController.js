const supabase = require('../config/database');

class AdminNoteController {
  // Get all admin notes
  async getAllAdminNotes(req, res) {
    try {
      const { data: notes, error } = await supabase
        .from('admin_notes')
        .select(`
          *,
          alumni:alumni_id (
            id,
            first_name,
            last_name,
            users:user_id (email)
          ),
          admin:admin_id (
            id,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error('Get all admin notes error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch admin notes'
      });
    }
  }

  // Get admin note by ID
  async getAdminNoteById(req, res) {
    try {
      const { id } = req.params;
      
      const { data: note, error } = await supabase
        .from('admin_notes')
        .select(`
          *,
          alumni:alumni_id (
            id,
            first_name,
            last_name,
            users:user_id (email)
          ),
          admin:admin_id (
            id,
            email
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      if (!note) {
        return res.status(404).json({
          success: false,
          error: 'Admin note not found'
        });
      }

      res.json({
        success: true,
        data: note
      });
    } catch (error) {
      console.error('Get admin note by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch admin note'
      });
    }
  }

  // Get admin notes by alumni ID
  async getAdminNotesByAlumniId(req, res) {
    try {
      const { alumniId } = req.params;
      
      const { data: notes, error } = await supabase
        .from('admin_notes')
        .select(`
          *,
          admin:admin_id (
            id,
            email
          )
        `)
        .eq('alumni_id', alumniId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error('Get admin notes by alumni ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch admin notes'
      });
    }
  }

  // Create new admin note
  async createAdminNote(req, res) {
    try {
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
          error: 'Not authorized to create admin notes'
        });
      }

      const { data: note, error } = await supabase
        .from('admin_notes')
        .insert({
          ...req.body,
          admin_id: userId
        })
        .select()
        .single();

      if (error) throw error;

      res.status(201).json({
        success: true,
        data: note
      });
    } catch (error) {
      console.error('Create admin note error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to create admin note'
      });
    }
  }

  // Update admin note
  async updateAdminNote(req, res) {
    try {
      const { id } = req.params;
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
          error: 'Not authorized to update admin notes'
        });
      }

      // Check if note exists and belongs to user
      const { data: existingNote, error: checkError } = await supabase
        .from('admin_notes')
        .select('admin_id')
        .eq('id', id)
        .single();

      if (checkError || !existingNote) {
        return res.status(404).json({
          success: false,
          error: 'Admin note not found'
        });
      }

      if (existingNote.admin_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to update this note'
        });
      }

      const { data: note, error } = await supabase
        .from('admin_notes')
        .update(req.body)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      res.json({
        success: true,
        data: note
      });
    } catch (error) {
      console.error('Update admin note error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to update admin note'
      });
    }
  }

  // Delete admin note
  async deleteAdminNote(req, res) {
    try {
      const { id } = req.params;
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
          error: 'Not authorized to delete admin notes'
        });
      }

      // Check if note exists and belongs to user
      const { data: existingNote, error: checkError } = await supabase
        .from('admin_notes')
        .select('admin_id')
        .eq('id', id)
        .single();

      if (checkError || !existingNote) {
        return res.status(404).json({
          success: false,
          error: 'Admin note not found'
        });
      }

      if (existingNote.admin_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to delete this note'
        });
      }

      const { error } = await supabase
        .from('admin_notes')
        .delete()
        .eq('id', id);

      if (error) throw error;

      res.json({
        success: true,
        message: 'Admin note deleted successfully'
      });
    } catch (error) {
      console.error('Delete admin note error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete admin note'
      });
    }
  }
}

module.exports = new AdminNoteController(); 