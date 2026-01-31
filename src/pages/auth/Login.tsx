import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Link as MuiLink,
  Alert,
  IconButton,
  InputAdornment,
  Divider
} from '@mui/material';
import { 
  Visibility, 
  VisibilityOff, 
  Email as EmailIcon, 
  Lock as LockIcon,
  ArrowForward as ArrowForwardIcon
} from '@mui/icons-material';

// Bilgi Alumni kırmızı renk paleti
const BILGI_RED = '#E30613';
const BILGI_RED_DARK = '#C00510';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { setUserRole } = useAuthStore();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const authData = await login({
        email: formData.email,
        password: formData.password
      });

      // useAuth.login returns Supabase auth data directly (not wrapped in { data })
      if (!authData?.user) {
        throw new Error('Giriş başarısız');
      }

      // useAuth hook will handle the redirection automatically
      // We don't need to do navigation here
      
    } catch (err: any) {
      let msg = 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.';
      
      if (err?.message?.includes('Invalid login credentials')) {
        msg = 'E-posta veya şifre hatalı.';
      } else if (err?.message?.includes('Email not confirmed')) {
        msg = 'E-posta adresiniz henüz onaylanmamış. Lütfen e-postanızı kontrol edin.';
        navigate('/auth/email-verification');
        return;
      } else if (err?.message) {
        msg = err.message;
      }
      
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #fff5f5 0%, #ffe0e0 50%, #ffd0d0 100%)',
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      py: 3,
      px: 2
    }}>
      <Paper elevation={8} sx={{ 
        width: 420, 
        maxWidth: '95vw', 
        borderRadius: 4,
        overflow: 'hidden',
        boxShadow: '0 25px 50px rgba(227, 6, 19, 0.15)'
      }}>
        {/* Kırmızı Header Bölümü */}
        <Box sx={{ 
          bgcolor: BILGI_RED,
          py: 5,
          px: 3,
          textAlign: 'center'
        }}>
          {/* Logo */}
          <img 
            src="/logolar/beyazseffaf.png" 
            alt="İstanbul Bilgi Üniversitesi Mezunlar Derneği" 
            style={{ 
              width: '100%',
              maxWidth: 380,
              height: 'auto',
              display: 'block',
              margin: '0 auto',
              objectFit: 'contain'
            }}
          />
        </Box>

        {/* Form Bölümü */}
        <Box sx={{ p: 4 }}>
          {error && (
            <Alert 
              severity="error" 
              sx={{ 
                mb: 3, 
                borderRadius: 2,
                '& .MuiAlert-icon': { color: BILGI_RED }
              }}
            >
              {error}
            </Alert>
          )}
          
          <Box component="form" onSubmit={handleSubmit} noValidate>
            {/* E-posta Alanı */}
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, color: '#333' }}>
              E-posta Adresi
            </Typography>
            <TextField
              name="email"
              type="email"
              placeholder="ornek@email.com"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              fullWidth
              required
              variant="outlined"
              sx={{ 
                mb: 2.5,
                '& .MuiOutlinedInput-root': { 
                  borderRadius: 3,
                  bgcolor: '#f8f9fa',
                  '&:hover': {
                    bgcolor: '#f0f1f2'
                  },
                  '&.Mui-focused': {
                    bgcolor: 'white',
                    '& fieldset': {
                      borderColor: BILGI_RED,
                      borderWidth: 2
                    }
                  }
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ color: '#9e9e9e' }} />
                  </InputAdornment>
                )
              }}
            />
            
            {/* Şifre Alanı */}
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, color: '#333' }}>
              Şifre
            </Typography>
            <TextField
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••"
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
              fullWidth
              required
              variant="outlined"
              sx={{ 
                mb: 1,
                '& .MuiOutlinedInput-root': { 
                  borderRadius: 3,
                  bgcolor: '#f8f9fa',
                  '&:hover': {
                    bgcolor: '#f0f1f2'
                  },
                  '&.Mui-focused': {
                    bgcolor: 'white',
                    '& fieldset': {
                      borderColor: BILGI_RED,
                      borderWidth: 2
                    }
                  }
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ color: '#9e9e9e' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton 
                      onClick={() => setShowPassword(!showPassword)} 
                      edge="end"
                      sx={{ color: '#9e9e9e' }}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
            
            {/* Şifremi Unuttum Linki */}
            <Box sx={{ textAlign: 'right', mb: 3 }}>
              <MuiLink 
                component={Link} 
                to="/forgot-password" 
                sx={{ 
                  color: BILGI_RED, 
                  textDecoration: 'none',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  '&:hover': {
                    textDecoration: 'underline'
                  }
                }}
              >
                Şifremi Unuttum
              </MuiLink>
            </Box>
            
            {/* Giriş Yap Butonu */}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              endIcon={!loading && <ArrowForwardIcon />}
              sx={{ 
                borderRadius: 3, 
                fontWeight: 600, 
                fontSize: 16,
                py: 1.5,
                bgcolor: BILGI_RED,
                boxShadow: '0 4px 12px rgba(227, 6, 19, 0.3)',
                '&:hover': {
                  bgcolor: BILGI_RED_DARK,
                  boxShadow: '0 6px 16px rgba(227, 6, 19, 0.4)',
                },
                '&:disabled': {
                  bgcolor: '#ffb3b3'
                }
              }}
            >
              {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
            </Button>
          </Box>
          
          {/* Ayırıcı */}
          <Divider sx={{ my: 3 }}>
            <Typography variant="body2" color="text.secondary">
              veya
            </Typography>
          </Divider>
          
          {/* Yeni Üyelik */}
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Henüz üye değil misiniz?
            </Typography>
            <Button
              component={Link}
              to="/register"
              variant="outlined"
              fullWidth
              sx={{ 
                borderRadius: 3,
                borderColor: BILGI_RED,
                borderWidth: 2,
                color: BILGI_RED,
                fontWeight: 600,
                py: 1.2,
                '&:hover': {
                  borderColor: BILGI_RED_DARK,
                  borderWidth: 2,
                  backgroundColor: 'rgba(227, 6, 19, 0.04)'
                }
              }}
            >
              Yeni Üyelik Başvurusu
            </Button>
          </Box>
          
          {/* Yardım Linkleri */}
          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <Typography variant="caption" color="text.secondary" display="block" mb={1}>
              Giriş sorunu mu yaşıyorsunuz?
            </Typography>
            <MuiLink 
              component={Link} 
              to="/auth/email-verification" 
              sx={{ 
                color: BILGI_RED, 
                textDecoration: 'none',
                fontSize: '0.875rem',
                fontWeight: 500,
                '&:hover': {
                  textDecoration: 'underline'
                }
              }}
            >
              E-posta Doğrulama
            </MuiLink>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default Login;

