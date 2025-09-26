import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const EmailVerification: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  
  const { user, resendEmailVerification } = useAuth();

  const handleResendEmail = async () => {
    if (!user?.email) {
      setError('Kullanıcı bilgisi bulunamadı');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await resendEmailVerification();
      setMessage('Doğrulama emaili tekrar gönderildi. Lütfen email kutunuzu kontrol edin.');
    } catch (error: any) {
      setError(error.message || 'Email gönderilirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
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
                Email Doğrulama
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
                <strong>{user?.email}</strong> adresine doğrulama linki gönderildi.
              </p>
            </div>

            <div className="text-left space-y-3 text-sm text-gray-600">
              <p><strong>Adımlar:</strong></p>
              <ol className="list-decimal list-inside space-y-1 ml-4">
                <li>Email kutunuzu kontrol edin</li>
                <li>Spam/junk klasörünü de kontrol etmeyi unutmayın</li>
                <li>Doğrulama linkine tıklayın</li>
                <li>Otomatik olarak onboarding sayfasına yönlendirileceksiniz</li>
              </ol>
            </div>

            {message && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                {message}
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <Button
                onClick={handleResendEmail}
                variant="outline"
                fullWidth
                isLoading={loading}
                disabled={loading}
              >
                {loading ? 'Gönderiliyor...' : 'Email Tekrar Gönder'}
              </Button>

              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Farklı email ile kayıt olmak ister misiniz?{' '}
                  <Link to="/register" className="text-primary hover:text-primary-dark font-medium">
                    Yeni Kayıt
                  </Link>
                </p>
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Zaten doğruladınız mı?{' '}
                  <Link to="/login" className="text-primary hover:text-primary-dark font-medium">
                    Giriş Yapın
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmailVerification;
