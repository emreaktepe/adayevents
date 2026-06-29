import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';

const EmailVerification: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [userEmail, setUserEmail] = useState<string>('');
  
  const { supabaseUser, resendEmailVerification } = useAuth();

  // Email adresini localStorage'dan veya supabaseUser'dan al
  useEffect(() => {
    if (supabaseUser?.email) {
      setUserEmail(supabaseUser.email);
    } else {
      // Kayıt sırasında email'i localStorage'a kaydet
      const savedEmail = localStorage.getItem('registration_email');
      if (savedEmail) {
        setUserEmail(savedEmail);
      }
    }
  }, [supabaseUser]);

  const handleResendEmail = async () => {
    const emailToUse = supabaseUser?.email || userEmail;
    
    if (!emailToUse) {
      setError('Email adresi bulunamadı. Lütfen yeniden kayıt olmayı deneyin.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      // Supabase'in resend fonksiyonunu doğrudan kullan
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: emailToUse
      });

      if (error) throw error;
      
      setMessage('Doğrulama emaili tekrar gönderildi. Lütfen email kutunuzu kontrol edin.');
    } catch (error: any) {
      console.error('Resend email error:', error);
      if (error.message?.includes('Invalid Refresh Token') || error.message?.includes('Refresh Token Not Found')) {
        setError('Oturum süresi dolmuş. Lütfen yeniden kayıt olmayı deneyin.');
      } else {
        setError(error.message || 'Email gönderilirken bir hata oluştu');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md border border-aday-ink/10">
        <CardHeader>
          <CardTitle className="text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-aday-blue text-aday-red font-display font-bold text-sm shadow-sticker">
                A<br />DAY
              </div>
              <h2 className="font-display text-xl font-bold text-aday-ink">
                E-posta Doğrulama
              </h2>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <svg className="mx-auto h-12 w-12 text-blue-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <h3 className="text-lg font-medium text-blue-900 mb-2">
                Email Adresinizi Doğrulayın
              </h3>
              <p className="text-blue-700">
                <strong>{userEmail || supabaseUser?.email || 'Email adresinize'}</strong> doğrulama linki gönderildi.
              </p>
            </div>

            <div className="text-left space-y-3 text-sm text-gray-600">
              <p><strong>Adımlar:</strong></p>
              <ol className="list-decimal list-inside space-y-1 ml-4">
                <li>Email kutunuzu kontrol edin</li>
                <li>Spam/junk klasörünü de kontrol etmeyi unutmayın</li>
                <li>Doğrulama linkine tıklayın</li>
                <li>Ardından üyelik formunu tamamlayabilirsiniz</li>
              </ol>
            </div>

            {message && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                {message}
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-red-500 mt-0.5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.314 15.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <div>
                    <p className="font-medium">{error}</p>
                    {error.includes('Oturum süresi dolmuş') && (
                      <p className="text-sm mt-1">
                        Bu durumda aşağıdaki seçenekleri deneyebilirsiniz:
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Button
                onClick={handleResendEmail}
                variant="outline"
                fullWidth
                isLoading={loading}
                disabled={loading || !userEmail}
              >
                {loading ? 'Gönderiliyor...' : 'Email Tekrar Gönder'}
              </Button>

              {!userEmail && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-sm text-yellow-800">
                    ⚠️ Email adresi bulunamadı. Lütfen yeniden kayıt olmayı deneyin.
                  </p>
                </div>
              )}

              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Farklı email ile kayıt olmak ister misiniz?{' '}
                  <Link to="/kayit" className="text-aday-blue hover:text-aday-blue-dark font-medium">
                    Yeni Kayıt
                  </Link>
                </p>
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Zaten doğruladınız mı?{' '}
                  <Link to="/giris" className="text-aday-blue hover:text-aday-blue-dark font-medium">
                    Giriş Yapın
                  </Link>
                </p>
              </div>

              {error?.includes('Oturum süresi dolmuş') && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2">💡 Alternatif Çözümler:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Yeni bir kayıt oluşturun (aynı email ile)</li>
                    <li>• Email kutunuzdaki eski doğrulama linkini kontrol edin</li>
                    <li>• Tarayıcınızı yeniden başlatıp tekrar deneyin</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmailVerification;
