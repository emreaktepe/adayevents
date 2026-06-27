import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Eye, EyeOff, Check, X, HelpCircle } from 'lucide-react';
import { emailService } from '../../services/emailService';
import {
  EMAIL_DUPLICATE_MESSAGE,
  isEmailRegistered,
  isValidEmailFormat,
} from '../../services/emailRegistrationService';
import RegistrationGuideModal from '../../components/auth/RegistrationGuideModal';

const GUIDE_SEEN_STORAGE_KEY = 'bilgi:registration_guide_seen_v1';
// "Nasıl üye olurum" videosu. Varsayılan olarak /public/video/ içindeki dosya
// kullanılır (modal kendi default'unu üretir). İsterseniz .env içinden override
// edilebilir; örn: VITE_REGISTRATION_GUIDE_VIDEO_SRC=/video/baska-isim.mp4
const REGISTRATION_GUIDE_VIDEO_SRC =
  (import.meta.env.VITE_REGISTRATION_GUIDE_VIDEO_SRC as string | undefined)?.trim() || undefined;

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [countdown, setCountdown] = useState(8);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailDuplicate, setEmailDuplicate] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  
  const { register } = useAuth();
  const navigate = useNavigate();

  // İlk ziyarette rehberi otomatik aç
  useEffect(() => {
    try {
      const seen = localStorage.getItem(GUIDE_SEEN_STORAGE_KEY);
      if (!seen) {
        setShowGuide(true);
      }
    } catch {
      // localStorage devre dışıysa sessizce yoksay
    }
  }, []);

  const handleGuideClose = () => {
    setShowGuide(false);
    try {
      localStorage.setItem(GUIDE_SEEN_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  };

  // Password validation checks
  const passwordChecks = useMemo(() => {
    const password = formData.password;
    return {
      minLength: password.length >= 8,
      hasLowercase: /[a-z]/.test(password),
      hasUppercase: /[A-Z]/.test(password),
      hasNumber: /[0-9]/.test(password),
    };
  }, [formData.password]);

  const isPasswordValid = useMemo(() => {
    return Object.values(passwordChecks).every(Boolean);
  }, [passwordChecks]);

  const passwordsMatch = useMemo(() => {
    return formData.password === formData.confirmPassword && formData.confirmPassword.length > 0;
  }, [formData.password, formData.confirmPassword]);

  // Countdown effect for success screen
  useEffect(() => {
    if (showSuccess && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (showSuccess && countdown === 0) {
      navigate('/email-verification');
    }
  }, [showSuccess, countdown, navigate]);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (name === 'email') {
      setEmailError('');
      setEmailDuplicate(false);
    }
  };

  const validateEmailAvailability = async (email: string): Promise<boolean> => {
    if (!isValidEmailFormat(email)) {
      setEmailError('');
      setEmailDuplicate(false);
      return true;
    }

    try {
      setCheckingEmail(true);
      const registered = await isEmailRegistered(email);
      if (registered) {
        setEmailError(EMAIL_DUPLICATE_MESSAGE);
        setEmailDuplicate(true);
        return false;
      }
      setEmailError('');
      setEmailDuplicate(false);
      return true;
    } catch (err) {
      console.error('Email availability check failed:', err);
      setEmailError('E-posta doğrulanamadı. Lütfen tekrar deneyin.');
      setEmailDuplicate(false);
      return false;
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (loading) return;

    setError('');
    setLoading(true);

    // Validation
    if (!isPasswordValid) {
      setError('Şifre gereksinimleri karşılanmıyor');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Şifreler eşleşmiyor');
      setLoading(false);
      return;
    }

    const emailAvailable = await validateEmailAvailability(formData.email);
    if (!emailAvailable) {
      setLoading(false);
      return;
    }

    try {
      const result = await register({
        email: formData.email,
        password: formData.password,
        role: 'alumni'
      });

      if (result?.error) throw result.error;

      emailService.sendOnboardingEmail({
        type: 'registration_started',
        email: formData.email
      }).catch((mailError) => {
        console.error('Registration onboarding email error:', mailError);
      });

      // Email'i localStorage'a kaydet (email verification sayfası için)
      localStorage.setItem('registration_email', formData.email);

      setShowSuccess(true);
      setCountdown(8); // Reset countdown

    } catch (error: any) {
      console.error('Register error:', error);
      const message = error?.message || '';
      const status = error?.status || error?.code;

      if (
        status === 429 ||
        message.toLowerCase().includes('too many requests') ||
        message.toLowerCase().includes('rate limit')
      ) {
        setError('Çok fazla kayıt denemesi yapıldı. Lütfen birkaç dakika bekleyip tekrar deneyin. E-posta geldiyse spam/gereksiz klasörünü de kontrol edin.');
      } else if (
        message.toLowerCase().includes('already registered') ||
        message.toLowerCase().includes('already exists') ||
        message.toLowerCase().includes('user already')
      ) {
        setEmailError(EMAIL_DUPLICATE_MESSAGE);
        setEmailDuplicate(true);
      } else {
        setError(message || 'Kayıt sırasında bir hata oluştu');
      }
    } finally {
      setLoading(false);
    }
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
        <Card className="w-full max-w-md shadow-lg border-0">
          <CardHeader className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-t-lg">
            <CardTitle className="text-center flex items-center justify-center space-x-2">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xl font-bold">Kayıt Başarılı!</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-6 p-8">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <svg className="mx-auto h-12 w-12 text-green-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <p className="text-green-800 font-medium">
                <strong>{formData.email}</strong> adresine doğrulama linki gönderildi.
              </p>
            </div>
            
            <div className="space-y-3">
              <p className="text-gray-700">
                Lütfen email kutunuzu kontrol edin ve doğrulama linkine tıklayın.
              </p>
              <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
                💡 <strong>İpucu:</strong> Email gelmezse spam/junk klasörünü de kontrol etmeyi unutmayın!
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                ⏱️ {countdown} saniye içinde otomatik olarak email doğrulama sayfasına yönlendirileceksiniz...
              </p>
              <div className="mt-2 bg-yellow-200 rounded-full h-2">
                <div 
                  className="bg-yellow-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${(8 - countdown) * 12.5}%` }}
                ></div>
              </div>
            </div>
            
            <div className="space-y-3">
              <Link 
                to="/email-verification" 
                className="inline-block w-full bg-primary text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors"
              >
                Hemen Email Doğrulama Sayfasına Git →
              </Link>
              
              <Link 
                to="/login" 
                className="inline-block text-gray-600 hover:text-gray-800 text-sm"
              >
                Giriş sayfasına dön
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <RegistrationGuideModal
        isOpen={showGuide}
        onClose={handleGuideClose}
        videoSrc={REGISTRATION_GUIDE_VIDEO_SRC}
      />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">
            <div className="flex flex-col items-center space-y-4">
              <img 
                src="/logo.jpg" 
                alt="Bilgi Üniversitesi Logo" 
                className="h-16 w-auto"
              />
              <h2 className="text-xl font-bold text-gray-900">
                Mezun Kaydı
              </h2>
            </div>
          </CardTitle>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="mt-3 mx-auto flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-700 transition-colors"
            aria-label="Üyelik süreci rehberini aç"
          >
            <HelpCircle className="h-4 w-4" />
            Üyelik Sürecini Tanı
          </button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Adresi
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                onBlur={() => {
                  if (isValidEmailFormat(formData.email)) {
                    void validateEmailAvailability(formData.email);
                  }
                }}
                className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary ${
                  emailError ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="ornek@email.com"
              />
              {checkingEmail && (
                <p className="text-xs text-gray-500 mt-1">E-posta kontrol ediliyor...</p>
              )}
              {emailError && (
                <div className="mt-1">
                  <p className="text-xs text-red-600">{emailError}</p>
                  {emailDuplicate && (
                    <Link
                      to={`/forgot-password?email=${encodeURIComponent(formData.email)}`}
                      className="text-xs text-primary hover:text-primary-dark font-medium mt-1 inline-block"
                    >
                      Şifrenizi sıfırlamak için tıklayın →
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Şifre
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  className={`block w-full px-3 py-2 pr-10 border rounded-md shadow-sm focus:outline-none focus:ring-2 transition-colors ${
                    formData.password.length > 0 
                      ? isPasswordValid 
                        ? 'border-green-500 focus:ring-green-500 focus:border-green-500' 
                        : 'border-orange-400 focus:ring-orange-500 focus:border-orange-500'
                      : 'border-gray-300 focus:ring-primary focus:border-primary'
                  }`}
                  placeholder="Güçlü bir şifre oluşturun"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
              
              {/* Password Requirements */}
              {(passwordFocused || formData.password.length > 0) && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs font-medium text-gray-700 mb-2">Şifre gereksinimleri:</p>
                  <ul className="space-y-1">
                    <li className={`flex items-center text-xs ${passwordChecks.minLength ? 'text-green-600' : 'text-gray-500'}`}>
                      {passwordChecks.minLength ? (
                        <Check className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      ) : (
                        <X className="h-3.5 w-3.5 mr-2 flex-shrink-0 text-gray-400" />
                      )}
                      En az 8 karakter
                    </li>
                    <li className={`flex items-center text-xs ${passwordChecks.hasLowercase ? 'text-green-600' : 'text-gray-500'}`}>
                      {passwordChecks.hasLowercase ? (
                        <Check className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      ) : (
                        <X className="h-3.5 w-3.5 mr-2 flex-shrink-0 text-gray-400" />
                      )}
                      En az bir küçük harf (a-z)
                    </li>
                    <li className={`flex items-center text-xs ${passwordChecks.hasUppercase ? 'text-green-600' : 'text-gray-500'}`}>
                      {passwordChecks.hasUppercase ? (
                        <Check className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      ) : (
                        <X className="h-3.5 w-3.5 mr-2 flex-shrink-0 text-gray-400" />
                      )}
                      En az bir büyük harf (A-Z)
                    </li>
                    <li className={`flex items-center text-xs ${passwordChecks.hasNumber ? 'text-green-600' : 'text-gray-500'}`}>
                      {passwordChecks.hasNumber ? (
                        <Check className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      ) : (
                        <X className="h-3.5 w-3.5 mr-2 flex-shrink-0 text-gray-400" />
                      )}
                      En az bir rakam (0-9)
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                Şifre Tekrar
              </label>
              <div className="relative mt-1">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`block w-full px-3 py-2 pr-10 border rounded-md shadow-sm focus:outline-none focus:ring-2 transition-colors ${
                    formData.confirmPassword.length > 0
                      ? passwordsMatch
                        ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                        : 'border-red-400 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300 focus:ring-primary focus:border-primary'
                  }`}
                  placeholder="Şifrenizi tekrar girin"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
              {formData.confirmPassword.length > 0 && (
                <p className={`mt-1 text-xs flex items-center ${passwordsMatch ? 'text-green-600' : 'text-red-500'}`}>
                  {passwordsMatch ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1" />
                      Şifreler eşleşiyor
                    </>
                  ) : (
                    <>
                      <X className="h-3.5 w-3.5 mr-1" />
                      Şifreler eşleşmiyor
                    </>
                  )}
                </p>
              )}
            </div>

            <Button
              type="submit"
              fullWidth
              isLoading={loading}
              disabled={loading || checkingEmail || emailDuplicate}
            >
              {loading ? 'Kayıt Oluşturuluyor...' : 'Kayıt Ol'}
            </Button>

            <div className="text-center">
              <p className="text-sm text-gray-600">
                Zaten hesabınız var mı?{' '}
                <Link to="/login" className="text-primary hover:text-primary-dark font-medium">
                  Giriş Yapın
                </Link>
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Register;
