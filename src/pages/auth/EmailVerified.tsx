import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Button from '../../components/ui/Button';
import { CheckCircle, ArrowRight, RefreshCw, AlertCircle, Mail } from 'lucide-react';
import { emailService } from '../../services/emailService';

const EmailVerified: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    handleEmailVerification();
  }, []);

  const handleRedirection = async (userId: string, role?: string) => {
    setRedirecting(true);
    if (role === 'admin') {
      navigate('/admin');
      return;
    }

    const { data: member } = await supabase
      .from('members')
      .select('onboarding_status, admin_approval_status')
      .eq('user_id', userId)
      .maybeSingle();

    if (!member || member.onboarding_status !== 'completed') {
      navigate('/uyelik');
    } else if (member.admin_approval_status === 'pending') {
      navigate('/onay-bekliyor');
    } else if (member.admin_approval_status === 'approved') {
      navigate('/panel');
    } else if (member.admin_approval_status === 'rejected') {
      navigate('/membership-rejected');
    } else {
      navigate('/uyelik');
    }
  };

  const handleEmailVerification = async () => {
    try {
      setLoading(true);
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('Giriş yapmanız gerekiyor.');

      setUserEmail(user.email || '');

      if (!user.email_confirmed_at) {
        setError('E-posta adresiniz henüz doğrulanmamış. Lütfen e-posta kutunuzu kontrol edin.');
        return;
      }

      await supabase.from('users').update({ is_verified: true }).eq('id', user.id);

      const mailKey = `aday_email_verified_${user.id}`;
      if (!localStorage.getItem(mailKey) && user.email) {
        emailService.sendOnboardingEmail({ type: 'email_verified', email: user.email }).then((r) => {
          if (r.success) localStorage.setItem(mailKey, '1');
        });
      }

      const { data: userData } = await supabase.from('users').select('role').eq('id', user.id).maybeSingle();
      setTimeout(() => handleRedirection(user.id, userData?.role), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Doğrulama hatası');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: userEmail });
    if (resendError) setError(resendError.message);
    else setError(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-aday-cream">
        <RefreshCw className="animate-spin h-10 w-10 text-aday-blue" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-aday-cream px-4">
        <div className="max-w-md w-full bg-white border border-aday-ink/10 rounded-2xl p-8 text-center">
          <AlertCircle className="h-12 w-12 text-aday-red mx-auto mb-4" />
          <h2 className="font-display text-xl font-bold mb-2">Doğrulama</h2>
          <p className="text-gray-600 mb-6 text-sm">{error}</p>
          <div className="space-y-2">
            {userEmail && (
              <Button variant="outline" fullWidth onClick={handleResend}>
                <Mail className="w-4 h-4 mr-2" /> Tekrar Gönder
              </Button>
            )}
            <Button fullWidth onClick={() => navigate('/giris')}>Giriş Yap</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-aday-cream px-4">
      <div className="max-w-md w-full bg-white border border-aday-ink/10 rounded-2xl p-8 text-center">
        <CheckCircle className="h-14 w-14 text-green-500 mx-auto mb-4" />
        <h2 className="font-display text-2xl font-bold text-aday-ink">E-posta Doğrulandı!</h2>
        <p className="text-gray-600 mt-2 text-sm">{userEmail}</p>
        <p className="text-gray-500 mt-4 text-sm">
          {redirecting ? 'Yönlendiriliyorsunuz...' : 'Sırada üyelik formunu tamamlamak var.'}
        </p>
        <Button className="mt-6" fullWidth onClick={async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: u } = await supabase.from('users').select('role').eq('id', user.id).maybeSingle();
            handleRedirection(user.id, u?.role);
          }
        }}>
          <ArrowRight className="w-4 h-4 mr-2" /> Devam Et
        </Button>
      </div>
    </div>
  );
};

export default EmailVerified;
