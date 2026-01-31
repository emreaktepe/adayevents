import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, Loader2, ArrowLeft, Check, X } from 'lucide-react';

const ResetPassword: React.FC = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isValidSession, setIsValidSession] = useState<boolean | null>(null);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const navigate = useNavigate();

  // Password validation checks
  const passwordChecks = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasLowercase: /[a-z]/.test(password),
      hasUppercase: /[A-Z]/.test(password),
      hasNumber: /[0-9]/.test(password),
    };
  }, [password]);

  const isPasswordValid = useMemo(() => {
    return Object.values(passwordChecks).every(Boolean);
  }, [passwordChecks]);

  const passwordsMatch = useMemo(() => {
    return password === confirmPassword && confirmPassword.length > 0;
  }, [password, confirmPassword]);

  useEffect(() => {
    // Check if we have a valid session from the reset link
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      // Check URL for access_token (Supabase sends this in the URL fragment)
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const type = hashParams.get('type');
      
      if (type === 'recovery' && accessToken) {
        // Set the session from the recovery token
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: hashParams.get('refresh_token') || '',
        });
        
        if (error) {
          console.error('Session error:', error);
          setIsValidSession(false);
        } else {
          setIsValidSession(true);
        }
      } else if (session) {
        setIsValidSession(true);
      } else {
        setIsValidSession(false);
      }
    };

    checkSession();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate password strength
    if (!isPasswordValid) {
      setError('Şifre gereksinimleri karşılanmıyor');
      return;
    }

    // Validate passwords match
    if (password !== confirmPassword) {
      setError('Şifreler eşleşmiyor');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) throw error;

      setSuccess(true);
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err: any) {
      console.error('Password update error:', err);
      setError(err.message || 'Şifre güncellenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Loading state while checking session
  if (isValidSession === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-gray-100">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#E30613] animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Doğrulanıyor...</p>
        </div>
      </div>
    );
  }

  // Invalid or expired link
  if (!isValidSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-gray-100 px-4">
        <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-2xl shadow-xl">
          <div className="text-center">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Geçersiz veya Süresi Dolmuş Bağlantı</h2>
            <p className="text-gray-600 mb-6">
              Bu şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Lütfen yeni bir şifre sıfırlama talebinde bulunun.
            </p>
            <Link
              to="/forgot-password"
              className="inline-flex items-center justify-center w-full py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#E30613] hover:bg-red-700 transition-colors"
            >
              Yeni Sıfırlama Bağlantısı Al
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center mt-4 text-gray-600 hover:text-[#E30613] transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Giriş Sayfasına Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-gray-100 px-4">
        <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-2xl shadow-xl">
          <div className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Şifreniz Güncellendi!</h2>
            <p className="text-gray-600 mb-2">
              Şifreniz başarıyla değiştirildi.
            </p>
            <p className="text-gray-500 text-sm mb-6">
              Giriş sayfasına yönlendiriliyorsunuz...
            </p>
            <Link
              to="/login"
              className="inline-flex items-center text-[#E30613] hover:text-red-700 font-medium"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Hemen Giriş Yap
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-gray-100 px-4">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-2xl shadow-xl">
        {/* Logo */}
        <div className="text-center">
          <img
            src="/logolar/yataybeyaz.jpeg"
            alt="Bilgi Mezunlar Derneği"
            className="h-16 mx-auto mb-6"
          />
          <h2 className="text-2xl font-bold text-gray-900">Yeni Şifre Belirle</h2>
          <p className="mt-2 text-gray-600">
            Hesabınız için yeni bir şifre oluşturun.
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
              <AlertCircle className="w-5 h-5 text-red-500 mr-3 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* New Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Yeni Şifre
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                className={`block w-full pl-10 pr-10 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 transition-colors ${
                  password.length > 0 
                    ? isPasswordValid 
                      ? 'border-green-500 focus:ring-green-500 focus:border-green-500' 
                      : 'border-orange-400 focus:ring-orange-500 focus:border-orange-500'
                    : 'border-gray-300 focus:ring-[#E30613] focus:border-[#E30613]'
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
            {(passwordFocused || password.length > 0) && (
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

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
              Şifre Tekrar
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`block w-full pl-10 pr-10 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 transition-colors ${
                  confirmPassword.length > 0
                    ? passwordsMatch
                      ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                      : 'border-red-400 focus:ring-red-500 focus:border-red-500'
                    : 'border-gray-300 focus:ring-[#E30613] focus:border-[#E30613]'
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
            {confirmPassword.length > 0 && (
              <p className={`mt-2 text-xs flex items-center ${passwordsMatch ? 'text-green-600' : 'text-red-500'}`}>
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

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#E30613] hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#E30613] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Güncelleniyor...
                </>
              ) : (
                'Şifreyi Güncelle'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
