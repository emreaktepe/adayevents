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
import { Visibility, VisibilityOff, School, AdminPanelSettings } from '@mui/icons-material';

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
      console.log('Login: Starting login process...');
      const result = await login({
        email: formData.email,
        password: formData.password
      });
      
      if (!result?.data?.user) {
        throw new Error('Giriş başarısız');
      }

      console.log('Login: Successful, waiting for useAuth redirection...');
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
      bgcolor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      py: 3
    }}>
      <Paper elevation={6} sx={{ 
        p: 4, 
        width: 400, 
        maxWidth: '90vw', 
        borderRadius: 4,
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
      }}>
        {/* Logo and Title */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <School sx={{ fontSize: 48, color: '#1976d2', mb: 2 }} />
          <Typography component="h1" variant="h4" fontWeight={700} mb={1}>
            Bilgi Alumni
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Mezun, Öğrenci ve Yönetici Girişi
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
            {error}
          </Alert>
        )}
        
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <TextField
            label="E-posta Adresi"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            fullWidth
            required
            variant="outlined"
            sx={{ 
              '& .MuiOutlinedInput-root': { borderRadius: 3 }
            }}
          />
          
          <TextField
            label="Şifre"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            fullWidth
            required
            variant="outlined"
            sx={{ 
              '& .MuiOutlinedInput-root': { borderRadius: 3 }
            }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />
          
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            sx={{ 
              mt: 2, 
              borderRadius: 3, 
              fontWeight: 600, 
              fontSize: 16,
              py: 1.5,
              background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1565c0, #1976d2)',
              }
            }}
          >
            {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </Button>
        </Box>
        
        <Divider sx={{ my: 3 }}>
          <Typography variant="body2" color="text.secondary">
            veya
          </Typography>
        </Divider>
        
        {/* Alternative Actions */}
        <Box sx={{ textAlign: 'center', space: 2 }}>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Hesabınız yok mu?
          </Typography>
          <Button
            component={Link}
            to="/register"
            variant="outlined"
            fullWidth
            sx={{ 
              borderRadius: 3,
              borderColor: '#1976d2',
              color: '#1976d2',
              '&:hover': {
                borderColor: '#1565c0',
                backgroundColor: 'rgba(25, 118, 210, 0.04)'
              }
            }}
          >
            Yeni Üyelik Başvurusu
          </Button>
        </Box>
        
        {/* Help Links */}
        <Box sx={{ textAlign: 'center', mt: 3, pt: 2, borderTop: '1px solid #e0e0e0' }}>
          <Typography variant="caption" color="text.secondary" display="block" mb={1}>
            Giriş sorunu mu yaşıyorsunuz?
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
            <MuiLink component={Link} to="/forgot-password" variant="caption" sx={{ color: '#1976d2' }}>
              Şifremi Unuttum
            </MuiLink>
            <MuiLink component={Link} to="/auth/email-verification" variant="caption" sx={{ color: '#1976d2' }}>
              E-posta Doğrulama
            </MuiLink>
          </Box>
        </Box>
        
        {/* Home Link */}
        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <MuiLink component={Link} to="/" variant="body2" sx={{ color: 'text.secondary', textDecoration: 'none' }}>
            ← Ana Sayfaya Dön
          </MuiLink>
        </Box>
      </Paper>
    </Box>
  );
};

export default Login;