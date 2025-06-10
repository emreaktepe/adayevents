const supabase = require('../config/database');
const crypto = require('crypto');
const { requiredOnboardingFields } = require('../config/onboarding_steps');

class OnboardingController {
  // Simplified Onboarding - Single form with minimum required fields
  async completeOnboarding(req, res) {
    try {
      const userId = req.user.userId;
      const {
        // Required Personal Info
        firstName,
        lastName,
        phoneNumber,
        birthDate,
        nationality,
        tcNo,
        
        // Required Professional Info
        company,
        jobTitle,
        educationLevel, // bachelor, master, phd
        department,
        graduationYear,
        
        // Required Documents
        diplomaDocument,
        membershipFormDocument,
        
        // Required Reference
        referenceMemberID,
        
        // Required Legal Consents
        kvkkAccepted,
        communicationPreferences,
        termsConditionsAccepted,
        privacyPolicyAccepted
      } = req.body;

      // Validate required fields
      const missingFields = [];
      if (!firstName) missingFields.push('firstName');
      if (!lastName) missingFields.push('lastName');
      if (!phoneNumber) missingFields.push('phoneNumber');
      if (!birthDate) missingFields.push('birthDate');
      if (!nationality) missingFields.push('nationality');
      if (!tcNo) missingFields.push('tcNo');
      if (!company) missingFields.push('company');
      if (!jobTitle) missingFields.push('jobTitle');
      if (!educationLevel) missingFields.push('educationLevel');
      if (!department) missingFields.push('department');
      if (!graduationYear) missingFields.push('graduationYear');
      if (!referenceMemberID) missingFields.push('referenceMemberID');
      if (!kvkkAccepted) missingFields.push('kvkkAccepted');
      if (!termsConditionsAccepted) missingFields.push('termsConditionsAccepted');
      if (!privacyPolicyAccepted) missingFields.push('privacyPolicyAccepted');

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          error: 'Eksik zorunlu alanlar',
          missingFields
        });
      }

      // Verify reference member exists and is active
      const { data: referenceMember, error: refError } = await supabase
        .from('alumni')
        .select('id, first_name, last_name, member_id')
        .eq('member_id', referenceMemberID)
        .eq('membership_status', 'active')
        .eq('admin_approval_status', 'approved')
        .single();

      if (refError || !referenceMember) {
        return res.status(400).json({
          success: false,
          error: 'Geçersiz referans üye ID. Lütfen aktif bir dernek üyesinin ID\'sini giriniz.'
        });
      }

      // TC Kimlik No encryption
      let encryptedTcNo = tcNo;
      if (tcNo && process.env.ENCRYPTION_KEY) {
        try {
          const cipher = crypto.createCipher('aes-256-cbc', process.env.ENCRYPTION_KEY);
          encryptedTcNo = cipher.update(tcNo, 'utf8', 'hex') + cipher.final('hex');
        } catch (error) {
          console.error('Encryption error:', error);
          encryptedTcNo = tcNo; // Fallback to plain text if encryption fails
        }
      }

      // Generate member ID
      const memberIdPrefix = 'BM';
      const year = new Date().getFullYear().toString().slice(-2);
      const { count } = await supabase
        .from('alumni')
        .select('*', { count: 'exact', head: true });
      
      const sequence = String(count + 1).padStart(4, '0');
      const generatedMemberId = `${memberIdPrefix}${year}${sequence}`;

      // Create alumni profile with minimum required data
      console.log('Creating simplified alumni profile for user:', userId);
      const profileData = {
        user_id: userId,
        member_id: generatedMemberId,
        first_name: firstName,
        last_name: lastName,
        birth_date: birthDate,
        nationality,
        tc_no: encryptedTcNo,
        phone_number: phoneNumber,
        company,
        job_title: jobTitle,
        education_level: educationLevel,
        department,
        graduation_year: parseInt(graduationYear),
        reference_member_id: referenceMemberID,
        reference_verified: true,
        reference_verified_at: new Date().toISOString(),
        onboarding_status: 'completed',
        onboarding_completed_at: new Date().toISOString(),
        admin_approval_status: 'pending',
        membership_status: 'pending',
        membership_type: 'regular',
        kvkk_accepted: kvkkAccepted,
        communication_preferences: communicationPreferences || [],
        terms_conditions_accepted: termsConditionsAccepted,
        privacy_policy_accepted: privacyPolicyAccepted,
        profile_completion_percentage: 30 // Basic profile is 30% complete
      };
      
      console.log('Profile data to insert:', profileData);
      
      const { data: alumni, error } = await supabase
        .from('alumni')
        .insert(profileData)
        .select()
        .single();

      if (error) {
        console.error('Alumni profile creation error:', error);
        return res.status(500).json({ 
          success: false,
          error: 'Profil oluşturulamadı', 
          details: error 
        });
      }

      console.log('Alumni profile created successfully:', alumni);

      // Create timeline entry
      try {
        await supabase
          .from('application_timeline')
          .insert({
            alumni_id: alumni.id,
            event_type: 'application_submitted',
            event_description: 'Üyelik başvurusu tamamlandı',
            event_data: {
              reference_member_id: referenceMemberID,
              reference_name: `${referenceMember.first_name} ${referenceMember.last_name}`
            },
            performed_by: userId
          });
      } catch (timelineError) {
        console.error('Timeline creation error:', timelineError);
        // Don't fail the request for timeline error
      }

      res.status(201).json({
        success: true,
        message: 'Üyelik başvurunuz başarıyla tamamlandı! Başvurunuz yöneticiler tarafından değerlendirilecektir.',
        data: {
          alumni,
          member_id: generatedMemberId,
          reference_verified: true,
          status: 'pending_approval'
        }
      });

    } catch (error) {
      console.error('Complete onboarding error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Sunucu hatası' 
      });
    }
  }

  // Check onboarding status
  async checkOnboardingStatus(req, res) {
    try {
      const userId = req.user.userId;

      const { data: alumni, error } = await supabase
        .from('alumni')
        .select('id, member_id, onboarding_status, admin_approval_status, membership_status, profile_completion_percentage')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') { // Not found is OK
        console.error('Check onboarding error:', error);
        return res.status(500).json({ 
          success: false,
          error: 'Sunucu hatası' 
        });
      }

      res.json({
        success: true,
        data: {
          hasCompletedOnboarding: !!alumni,
          onboardingStatus: alumni?.onboarding_status || 'not_started',
          adminApprovalStatus: alumni?.admin_approval_status || null,
          membershipStatus: alumni?.membership_status || null,
          memberId: alumni?.member_id || null,
          profileCompletionPercentage: alumni?.profile_completion_percentage || 0
        }
      });

    } catch (error) {
      console.error('Check onboarding error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Sunucu hatası' 
      });
    }
  }

  // Profil güncelleme
  async updateProfile(req, res) {
    try {
      const userId = req.user.userId;
      const updateData = req.body;

      // TC Kimlik No güncelleniyorsa şifrele
      if (updateData.tcNo && process.env.ENCRYPTION_KEY) {
        try {
          const cipher = crypto.createCipher('aes-256-cbc', process.env.ENCRYPTION_KEY);
          updateData.tc_no = cipher.update(updateData.tcNo, 'utf8', 'hex') + cipher.final('hex');
          delete updateData.tcNo; // Remove original field
        } catch (error) {
          console.error('Encryption error:', error);
          updateData.tc_no = updateData.tcNo; // Fallback to plain text
          delete updateData.tcNo;
        }
      }

      const { data: alumni, error } = await supabase
        .from('alumni')
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        console.error('Profile update error:', error);
        return res.status(500).json({ error: 'Profil güncellenemedi' });
      }

      res.json({
        message: 'Profil başarıyla güncellendi',
        alumni
      });

    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }

  // Validate member reference
  async validateMemberReference(req, res) {
    try {
      const { referenceMemberID } = req.body;

      if (!referenceMemberID) {
        return res.status(400).json({
          success: false,
          error: 'Referans üye ID gereklidir'
        });
      }

      // Check if reference member exists and is active
      const { data: referenceMember, error: referenceError } = await supabase
        .from('alumni')
        .select('id, first_name, last_name, member_id')
        .eq('member_id', referenceMemberID)
        .eq('membership_status', 'active')
        .eq('admin_approval_status', 'approved')
        .single();

      if (referenceError || !referenceMember) {
        return res.status(400).json({
          success: false,
          error: 'Geçersiz referans üye ID. Lütfen aktif bir dernek üyesinin ID\'sini giriniz.'
        });
      }

      res.json({
        success: true,
        message: 'Referans üye doğrulandı',
        data: {
          referenceName: `${referenceMember.first_name} ${referenceMember.last_name}`,
          memberId: referenceMember.member_id,
          verified: true
        }
      });

    } catch (error) {
      console.error('Validate member reference error:', error);
      res.status(500).json({
        success: false,
        error: 'Sunucu hatası'
      });
    }
  }
}

module.exports = new OnboardingController(); 