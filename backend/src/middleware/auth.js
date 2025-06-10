const supabase = require('../config/database');

// Simplified auth middleware - ONLY Supabase Auth
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token bulunamadı' });
    }

    const token = authHeader.split(' ')[1];
    
    // Supabase JWT doğrulaması
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ error: 'Geçersiz token' });
    }

    // User metadata'dan role al
    const role = user.app_metadata?.role || 'alumni';
    
    // Request'e user bilgilerini ekle
    req.user = {
      userId: user.id,
      email: user.email,
      role: role,
      supabaseUser: user
    };
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ error: 'Kimlik doğrulama hatası' });
  }
};

// Admin yetkisi kontrolü
const adminMiddleware = (req, res, next) => {
  if (!req.user || !['admin', 'moderator'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }
  next();
};

// Role kontrol middleware'i
const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Bu işlem için ${allowedRoles.join(' veya ')} yetkisi gerekli` 
      });
    }
    next();
  };
};

module.exports = {
  authMiddleware,
  adminMiddleware,
  roleMiddleware
}; 