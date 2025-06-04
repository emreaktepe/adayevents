const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const supabase = require('../config/database');
const { sendVerificationEmail } = require('../services/emailService');

class AuthController {
  // Üye Kaydı - Step 1
  async register(req, res) {
    try {
      const { email, password } = req.body;

      // Email kontrolü
      const { data: existingUser } = await supabase
        .from('users')
        .select('email')
        .eq('email', email)
        .single();

      if (existingUser) {
        return res.status(409).json({ 
          error: 'Bu email adresi zaten kayıtlı' 
        });
      }

      // Şifre hashleme
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Verification token oluştur
      const verificationToken = crypto.randomBytes(32).toString('hex');

      // Kullanıcı oluştur
      const { data: newUser, error } = await supabase
        .from('users')
        .insert({
          email,
          password: hashedPassword,
          verification_token: verificationToken,
          role: 'alumni',
          is_verified: false
        })
        .select()
        .single();

      if (error) {
        console.error('User creation error:', error);
        return res.status(500).json({ error: 'Kayıt oluşturulamadı' });
      }

      // Verification email gönder
      await sendVerificationEmail(email, verificationToken);

      // JWT token oluştur
      const token = jwt.sign(
        { userId: newUser.id, email: newUser.email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.status(201).json({
        message: 'Kayıt başarılı! Lütfen email adresinizi doğrulayın.',
        token,
        user: {
          id: newUser.id,
          email: newUser.email,
          isVerified: newUser.is_verified
        }
      });

    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }

  // Email Doğrulama
  async verifyEmail(req, res) {
    try {
      const { token } = req.params;

      const { data: user, error } = await supabase
        .from('users')
        .update({ 
          is_verified: true,
          verification_token: null 
        })
        .eq('verification_token', token)
        .select()
        .single();

      if (error || !user) {
        return res.status(400).json({ 
          error: 'Geçersiz veya süresi dolmuş doğrulama linki' 
        });
      }

      res.json({ 
        message: 'Email adresiniz başarıyla doğrulandı!',
        redirect: '/onboarding'
      });

    } catch (error) {
      console.error('Verify email error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }

  // Giriş
  async login(req, res) {
    try {
      const { email, password } = req.body;

      const { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

      if (!user) {
        return res.status(401).json({ error: 'Geçersiz email veya şifre' });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Geçersiz email veya şifre' });
      }

      if (!user.is_verified) {
        return res.status(403).json({ 
          error: 'Lütfen önce email adresinizi doğrulayın' 
        });
      }

      // Kullanıcının alumni profili var mı kontrol et
      const { data: alumniProfile } = await supabase
        .from('alumni')
        .select('id')
        .eq('user_id', user.id)
        .single();

      // Son giriş tarihini güncelle
      await supabase
        .from('users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', user.id);

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          hasCompletedOnboarding: !!alumniProfile
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }

  // Kullanıcı bilgilerini getir
  async getMe(req, res) {
    try {
      const userId = req.user.userId;

      const { data: user } = await supabase
        .from('users')
        .select('id, email, role, is_verified')
        .eq('id', userId)
        .single();

      if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
      }

      // Alumni profili varsa onu da getir
      const { data: alumniProfile } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', userId)
        .single();

      res.json({
        user: {
          ...user,
          hasCompletedOnboarding: !!alumniProfile,
          alumniProfile: alumniProfile || null
        }
      });

    } catch (error) {
      console.error('Get me error:', error);
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }
}

module.exports = new AuthController(); 