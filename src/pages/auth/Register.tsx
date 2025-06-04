import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Link as MuiLink,
  Alert,
  IconButton,
  InputAdornment
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';

const Register = () => {
  const navigate = useNavigate();
  const { register, login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (formData.password !== formData.confirmPassword) {
      setError('Şifreler eşleşmiyor');
      return;
    }

    setLoading(true);

    try {
      await register({
        email: formData.email,
        password: formData.password
      });
      setSuccess(true);
    } catch (err: unknown) {
      let msg = 'Kayıt olurken bir hata oluştu';
      if (typeof err === 'object' && err !== null) {
        if ('message' in err && typeof err.message === 'string') msg = err.message;
        // @ts-ignore
        else if ('error_description' in err && typeof err.error_description === 'string') msg = err.error_description;
        // @ts-ignore
        else if ('data' in err && err.data && typeof err.data.message === 'string') msg = err.data.message;
      }
      if (msg.toLowerCase().includes('user already registered') || msg.toLowerCase().includes('already registered')) {
        setError('Bu e-posta ile zaten bir hesap var.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Doğrulamayı tamamladım butonu
  const handleConfirm = async () => {
    setConfirmLoading(true);
    setError('');
    try {
      await login({
        email: formData.email,
        password: formData.password
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError('Hesabınız henüz doğrulanmamış veya giriş yapılamadı. Lütfen e-posta adresinizi doğruladığınızdan emin olun.');
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Paper elevation={3} sx={{ p: 4, width: 380, maxWidth: '90vw', borderRadius: 3 }}>
        <Typography component="h1" variant="h5" align="center" fontWeight={700} mb={2}>
          Kayıt Ol
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2, fontSize: 14, textAlign: 'center' }}>{error}</Alert>
        )}
        {success ? (
          <>
            <Alert severity="success" sx={{ mb: 2, fontSize: 14, textAlign: 'center' }}>
              E-posta adresinize bir doğrulama maili gönderildi. Lütfen e-posta kutunuzu kontrol edin ve doğrulama işlemini tamamladıktan sonra aşağıdaki butona tıklayın.
            </Alert>
            <Button
              fullWidth
              variant="contained"
              color="primary"
              onClick={handleConfirm}
              disabled={confirmLoading}
              sx={{ mt: 2, borderRadius: 2, fontWeight: 600, fontSize: 16 }}
            >
              {confirmLoading ? 'Kontrol Ediliyor...' : 'Doğrulamayı Tamamladım'}
            </Button>
          </>
        ) : (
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
              autoComplete="new-password"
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
            <TextField
              label="Şifre Tekrar"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              fullWidth
              required
              size="medium"
              sx={{ borderRadius: 2 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowConfirmPassword((v) => !v)} edge="end" tabIndex={-1}>
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 1, borderRadius: 2, fontWeight: 600, fontSize: 16 }}
              disabled={loading}
            >
              {loading ? 'Kayıt Yapılıyor...' : 'Kayıt Ol'}
            </Button>
          </Box>
        )}
        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <MuiLink component={Link} to="/login" variant="body2" sx={{ color: 'primary.main', fontWeight: 500 }}>
            Zaten hesabınız var mı? Giriş yapın
          </MuiLink>
        </Box>
      </Paper>
    </Box>
  );
};

export default Register;