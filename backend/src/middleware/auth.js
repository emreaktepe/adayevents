const jwt = require('jsonwebtoken');
const supabase = require('../config/database');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Token bulunamadı' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Kullanıcının varlığını kontrol et
    const { data: user } = await supabase
      .from('users')
      .select('id, email, role, is_verified')
      .eq('id', decoded.userId)
      .single();

    if (!user) {
      return res.status(401).json({ error: 'Geçersiz token' });
    }

    // Email doğrulaması gerekiyorsa kontrol et
    if (!user.is_verified) {
      return res.status(403).json({ 
        error: 'Lütfen önce email adresinizi doğrulayın' 
      });
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role
    };
    
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Geçersiz token' });
  }
};

// Admin yetkisi kontrolü
const adminMiddleware = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }
  next();
};

module.exports = {
  authMiddleware,
  adminMiddleware
}; 