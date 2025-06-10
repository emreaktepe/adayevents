import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { CheckCircle, ArrowRight, RefreshCw, AlertCircle, Mail, User } from 'lucide-react';

const EmailVerified: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    handleEmailVerification();
  }, []);

  const handleEmailVerification = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      console.log('EmailVerified: Current user:', user);
      console.log('EmailVerified: User error:', userError);
      
      if (userError) {
        throw new Error('Kullanıcı bilgileri alınamadı.');
      }

      if (!user) {
        throw new Error('Giriş yapmanız gerekiyor.');
      }

      setUserEmail(user.email || '');
      console.log('EmailVerified: User email confirmed at:', user.email_confirmed_at);

      // Check if email is already confirmed
      if (user.email_confirmed_at) {
        setSuccess(true);
        console.log('EmailVerified: Email is confirmed, updating user verification status...');
        
        // Update user verification status in our users table
        const { error: updateError } = await supabase
          .from('users')
          .update({ is_verified: true })
          .eq('id', user.id);

        if (updateError) {
          console.error('EmailVerified: User verification update error:', updateError);
        } else {
          console.log('EmailVerified: User verification status updated successfully');
        }

        // Auto redirect after 3 seconds
        console.log('EmailVerified: Setting up auto-redirect in 3 seconds...');
        setTimeout(() => {
          handleRedirection();
        }, 3000);
      } else {
        console.log('EmailVerified: Email not confirmed yet, checking if user needs to verify');
        // Email henüz doğrulanmamış - kullanıcıya yardımcı ol
        setError('E-posta adresiniz henüz doğrulanmamış. Lütfen e-posta kutunuzu kontrol edin ve doğrulama linkine tıklayın.');
      }
    } catch (error: any) {
      console.error('EmailVerified: Email verification error:', error);
      setError(error.message || 'E-posta doğrulama sırasında hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleRedirection = async () => {
    try {
      setRedirecting(true);
      console.log('EmailVerified: Starting redirection process...');
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('EmailVerified: No user found, redirecting to login');
        navigate('/login');
        return;
      }

      console.log('EmailVerified: User found:', user.email);

      // Get user role
      const { data: userData, error: roleError } = await supabase
        .from('users')
        .select('role, is_verified')
        .eq('id', user.id)
        .single();

      if (roleError) {
        console.error('EmailVerified: Role check error:', roleError);
        console.log('EmailVerified: Defaulting to onboarding due to role error');
        navigate('/onboarding');
        return;
      }

      console.log('EmailVerified: User data:', userData);

      // Admin redirect
      if (userData?.role === 'admin') {
        console.log('EmailVerified: Admin user, redirecting to admin panel');
        navigate('/admin');
        return;
      }

      // For all users (including alumni), check if they have completed onboarding
      console.log('EmailVerified: Checking alumni profile for user...');
      
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select('id, onboarding_status, admin_approval_status')
        .eq('user_id', user.id)
        .single();
      
      console.log('EmailVerified: Alumni data:', alumniData);
      console.log('EmailVerified: Alumni error:', alumniError);
      
      if (!alumniData || alumniData.onboarding_status !== 'completed') {
        // No alumni profile or onboarding not completed
        console.log('EmailVerified: No alumni profile or onboarding not completed, redirecting to onboarding');
        navigate('/onboarding');
      } else if (alumniData.admin_approval_status === 'pending') {
        console.log('EmailVerified: Alumni pending approval, redirecting to pending-approval');
        navigate('/pending-approval');
      } else if (alumniData.admin_approval_status === 'approved') {
        console.log('EmailVerified: Alumni approved, redirecting to dashboard');
        navigate('/dashboard');
      } else if (alumniData.admin_approval_status === 'rejected') {
        console.log('EmailVerified: Alumni rejected, redirecting to membership-rejected');
        navigate('/membership-rejected');
      } else {
        console.log('EmailVerified: Unknown alumni status, defaulting to onboarding');
        navigate('/onboarding');
      }
    } catch (error) {
      console.error('EmailVerified: Redirection error:', error);
      console.log('EmailVerified: Error occurred, defaulting to onboarding');
      navigate('/onboarding');
    }
  };

  const handleManualContinue = () => {
    handleRedirection();
  };

  const handleResendEmail = async () => {
    try {
      setError(null);
      
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: userEmail
      });

      if (error) throw error;

      alert('Doğrulama e-postası tekrar gönderildi. Lütfen e-posta kutunuzu kontrol edin.');
    } catch (error: any) {
      setError('E-posta tekrar gönderilirken hata oluştu: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <RefreshCw className="animate-spin h-12 w-12 text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">E-posta doğrulanıyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="p-8 max-w-md w-full text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Doğrulama Hatası
          </h2>
          <p className="text-gray-600 mb-6">
            {error}
          </p>
          <div className="space-y-3">
            <Button onClick={handleManualContinue} variant="primary" className="w-full">
              <User className="h-4 w-4 mr-2" />
              Profil Oluşturmaya Devam Et
            </Button>
            {userEmail && (
              <Button onClick={handleResendEmail} variant="outline" className="w-full">
                <Mail className="h-4 w-4 mr-2" />
                Doğrulama E-postası Tekrar Gönder
              </Button>
            )}
            <Button 
              onClick={() => navigate('/login')} 
              variant="outline" 
              className="w-full"
            >
              Giriş Sayfasına Dön
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="p-8 max-w-md w-full text-center">
        {/* Success Animation */}
        <div className="relative mb-6">
          <div className="mx-auto h-24 w-24 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="h-12 w-12 text-green-500" />
          </div>
          {success && (
            <div className="absolute inset-0 rounded-full border-4 border-green-200 animate-pulse"></div>
          )}
        </div>

        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          E-posta Doğrulandı! 🎉
        </h2>
        
        <p className="text-lg text-gray-600 mb-4">
          Tebrikler! E-posta adresiniz başarıyla doğrulandı.
        </p>

        {userEmail && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-center">
              <Mail className="h-5 w-5 text-green-600 mr-2" />
              <span className="text-sm font-medium text-green-800">
                {userEmail}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">
              Sırada Ne Var?
            </h3>
            <p className="text-sm text-blue-700">
              Şimdi profilinizi oluşturabilir ve alumni ağımıza katılabilirsiniz.
            </p>
          </div>

          {redirecting ? (
            <div className="flex items-center justify-center py-4">
              <RefreshCw className="animate-spin h-5 w-5 text-blue-500 mr-2" />
              <span className="text-blue-600">Yönlendiriliyorsunuz...</span>
            </div>
          ) : (
            <>
              <Button 
                onClick={handleManualContinue} 
                variant="primary" 
                className="w-full"
              >
                <ArrowRight className="h-4 w-4 mr-2" />
                Profil Oluşturmaya Devam Et
              </Button>
              
              <p className="text-xs text-gray-500">
                3 saniye içinde otomatik olarak yönlendirileceksiniz...
              </p>
            </>
          )}
          
          {/* Debug Information */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-left">
            <h4 className="text-xs font-semibold text-yellow-900 mb-2">Debug Bilgisi:</h4>
            <div className="text-xs text-yellow-800 space-y-1">
              <div>E-posta: {userEmail}</div>
              <div>Başarılı: {success ? 'Evet' : 'Hayır'}</div>
              <div>Yönlendiriliyor: {redirecting ? 'Evet' : 'Hayır'}</div>
              <div>Browser Console'unu kontrol edin</div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-3">
              İstanbul Bilgi Üniversitesi Mezunlar Derneği'ne hoş geldiniz!
            </p>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-bold text-blue-600">500+</div>
                <div className="text-xs text-gray-500">Aktif Üye</div>
              </div>
              <div>
                <div className="text-lg font-bold text-green-600">50+</div>
                <div className="text-xs text-gray-500">Etkinlik</div>
              </div>
              <div>
                <div className="text-lg font-bold text-purple-600">100+</div>
                <div className="text-xs text-gray-500">İş Fırsatı</div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Support */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Sorularınız mı var?{' '}
            <button
              onClick={() => window.open('mailto:alumni@bilgi.edu.tr')}
              className="text-blue-600 hover:text-blue-500"
            >
              Bizimle iletişime geçin
            </button>
          </p>
        </div>
      </Card>
    </div>
  );
};

export default EmailVerified;