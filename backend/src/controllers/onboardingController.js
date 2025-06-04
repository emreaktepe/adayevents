const supabase = require('../config/database');
const crypto = require('crypto');

class OnboardingController {
  // Onboarding - Step 2: Profil Tamamlama
  async completeProfile(req, res) {
    try {
      const userId = req.user.userId;
      const {
        // Kişisel Bilgiler
        firstName,
        lastName,
        maidenName,
        gender,
        birthDate,
        nationality,
        tcNo,
        
        // İletişim
        phoneNumber,
        mobileNumber,
        address,
        
        // Eğitim
        studentNumber,
        faculty,
        department,
        program,
        enrollmentYear,
        graduationYear,
        degree,
        gpa,
        diplomaNumber,
        
        // Profesyonel
        currentJob,
        linkedinUrl,
        website,
        
        // Profil
        bio,
        skills,
        interests
      } = req.body;

      // TC Kimlik No şifreleme
      const encryptedTcNo = crypto.createCipheriv(
        'aes-256-cbc',
        Buffer.from(process.env.ENCRYPTION_KEY, 'hex'),
        Buffer.from(process.env.ENCRYPTION_IV, 'hex')
      ).update(tcNo).final('hex');

      // Alumni profili oluştur
      const { data: alumni, error } = await supabase
        .from('alumni')
        .insert({
          user_id: userId,
          first_name: firstName,
          last_name: lastName,
          maiden_name: maidenName,
          gender,
          birth_date: birthDate,
          nationality,
          tc_no: encryptedTcNo,
          phone_number: phoneNumber,
          mobile_number: mobileNumber,
          address,
          student_number: studentNumber,
          faculty,
          department,
          program,
          enrollment_year: enrollmentYear,
          graduation_year: graduationYear,
          degree,
          gpa,
          diploma_number: diplomaNumber,
          current_job: currentJob,
          linkedin_url: linkedinUrl,
          website,
          bio,
          skills,
          interests,
          membership_status: 'pending' // Admin onayı bekliyor
        })
        .select()
        .single();

      if (error) {
        console.error('Alumni profile creation error:', error);
        return res.status(500).json({ error: 'Profil oluşturulamadı' });
      }

      res.status(201).json({
        message: 'Profiliniz başarıyla oluşturuldu! Üyeliğiniz onay sürecinde.',
        alumni
      });

    } catch (error) {
      console.error('Complete profile error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }

  // Onboarding durumunu kontrol et
  async checkOnboardingStatus(req, res) {
    try {
      const userId = req.user.userId;

      const { data: alumni } = await supabase
        .from('alumni')
        .select('id, membership_status')
        .eq('user_id', userId)
        .single();

      res.json({
        hasCompletedOnboarding: !!alumni,
        membershipStatus: alumni?.membership_status
      });

    } catch (error) {
      console.error('Check onboarding error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }

  // Profil güncelleme
  async updateProfile(req, res) {
    try {
      const userId = req.user.userId;
      const updateData = req.body;

      // TC Kimlik No güncelleniyorsa şifrele
      if (updateData.tcNo) {
        updateData.tcNo = crypto.createCipheriv(
          'aes-256-cbc',
          Buffer.from(process.env.ENCRYPTION_KEY, 'hex'),
          Buffer.from(process.env.ENCRYPTION_IV, 'hex')
        ).update(updateData.tcNo).final('hex');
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
}

module.exports = new OnboardingController(); 