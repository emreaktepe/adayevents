import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import {
  Box,
  Button,
  TextField,
  Typography,
  Container,
  Paper,
  Link as MuiLink,
  Alert,
  IconButton,
  InputAdornment
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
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
      await login({
        email: formData.email,
        password: formData.password
      });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      let msg = 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.';
      if (err?.code === 'email_not_confirmed') {
        msg = 'E-posta adresiniz henüz onaylanmamış. Lütfen e-posta adresinizi onaylayın.';
      } else if (typeof err === 'object' && err !== null) {
        if ('message' in err && typeof err.message === 'string') msg = err.message;
        // @ts-ignore
        else if ('error_description' in err && typeof err.error_description === 'string') msg = err.error_description;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Paper elevation={3} sx={{ p: 4, width: 360, maxWidth: '90vw', borderRadius: 3 }}>
        <Typography component="h1" variant="h5" align="center" fontWeight={700} mb={2}>
          Giriş Yap
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2, fontSize: 14, textAlign: 'center' }}>{error}</Alert>
        )}
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="E-posta"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            fullWidth
            required
            size="medium"
            sx={{ borderRadius: 2 }}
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
            size="medium"
            sx={{ borderRadius: 2 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword((v) => !v)} edge="end" tabIndex={-1}>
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
            color="primary"
            size="large"
            sx={{ mt: 1, borderRadius: 2, fontWeight: 600, fontSize: 16 }}
            disabled={loading}
          >
            {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </Button>
        </Box>
        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <MuiLink component={Link} to="/register" variant="body2" sx={{ color: 'primary.main', fontWeight: 500 }}>
            Hesabınız yok mu? Kayıt Ol
          </MuiLink>
        </Box>
      </Paper>
    </Box>
  );
};

export default Login;