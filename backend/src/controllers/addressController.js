const supabase = require('../config/database');

class AddressController {
  // Get all addresses
  async getAllAddresses(req, res) {
    try {
      const { data: addresses, error } = await supabase
        .from('addresses')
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
        data: addresses
      });
    } catch (error) {
      console.error('Get all addresses error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch addresses'
      });
    }
  }

  // Get address by ID
  async getAddressById(req, res) {
    try {
      const { id } = req.params;
      
      const { data: address, error } = await supabase
        .from('addresses')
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
      if (!address) {
        return res.status(404).json({
          success: false,
          error: 'Address not found'
        });
      }

      res.json({
        success: true,
        data: address
      });
    } catch (error) {
      console.error('Get address by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch address'
      });
    }
  }

  // Get addresses by alumni ID
  async getAddressesByAlumniId(req, res) {
    try {
      const { alumniId } = req.params;
      
      const { data: addresses, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('alumni_id', alumniId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({
        success: true,
        data: addresses
      });
    } catch (error) {
      console.error('Get addresses by alumni ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch addresses'
      });
    }
  }

  // Create new address
  async createAddress(req, res) {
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

      const { data: address, error } = await supabase
        .from('addresses')
        .insert({
          ...req.body,
          alumni_id: alumni.id
        })
        .select()
        .single();

      if (error) throw error;

      res.status(201).json({
        success: true,
        data: address
      });
    } catch (error) {
      console.error('Create address error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to create address'
      });
    }
  }

  // Update address
  async updateAddress(req, res) {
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

      // Check if address belongs to user
      const { data: existingAddress, error: checkError } = await supabase
        .from('addresses')
        .select('alumni_id')
        .eq('id', id)
        .single();

      if (checkError || !existingAddress) {
        return res.status(404).json({
          success: false,
          error: 'Address not found'
        });
      }

      if (existingAddress.alumni_id !== alumni.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to update this address'
        });
      }

      const { data: address, error } = await supabase
        .from('addresses')
        .update(req.body)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      res.json({
        success: true,
        data: address
      });
    } catch (error) {
      console.error('Update address error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to update address'
      });
    }
  }

  // Delete address
  async deleteAddress(req, res) {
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

      // Check if address belongs to user
      const { data: existingAddress, error: checkError } = await supabase
        .from('addresses')
        .select('alumni_id')
        .eq('id', id)
        .single();

      if (checkError || !existingAddress) {
        return res.status(404).json({
          success: false,
          error: 'Address not found'
        });
      }

      if (existingAddress.alumni_id !== alumni.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to delete this address'
        });
      }

      const { error } = await supabase
        .from('addresses')
        .delete()
        .eq('id', id);

      if (error) throw error;

      res.json({
        success: true,
        message: 'Address deleted successfully'
      });
    } catch (error) {
      console.error('Delete address error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete address'
      });
    }
  }

  // Set primary address
  async setPrimaryAddress(req, res) {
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

      // Get address to check ownership and type
      const { data: address, error: addressError } = await supabase
        .from('addresses')
        .select('alumni_id, address_type')
        .eq('id', id)
        .single();

      if (addressError || !address) {
        return res.status(404).json({
          success: false,
          error: 'Address not found'
        });
      }

      if (address.alumni_id !== alumni.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to update this address'
        });
      }

      // Set all addresses of this type to not primary
      await supabase
        .from('addresses')
        .update({ is_primary: false })
        .eq('alumni_id', alumni.id)
        .eq('address_type', address.address_type);

      // Set this address as primary
      const { data: updatedAddress, error } = await supabase
        .from('addresses')
        .update({ is_primary: true })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      res.json({
        success: true,
        data: updatedAddress
      });
    } catch (error) {
      console.error('Set primary address error:', error);
      res.status(400).json({
        success: false,
        error: 'Failed to set primary address'
      });
    }
  }
}

module.exports = new AddressController(); 