import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Mail, ArrowLeft, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const AdayLogo = () => (
  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-aday-blue text-aday-red font-display font-bold text-sm shadow-sticker mb-4">
    A<br />DAY
  </div>
);

const ForgotPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const prefill = searchParams.get('email')?.trim();
    if (prefill) setEmail(prefill);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setIsSubmitted(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('rate limit')) {
        setError('Çok fazla deneme yaptınız. Lütfen birkaç dakika bekleyip tekrar deneyin.');
      } else if (message.includes('User not found')) {
        setIsSubmitted(true);
      } else {
        setError(message || 'Şifre sıfırlama e-postası gönderilemedi. Lütfen tekrar deneyin.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-aday-cream flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white border border-aday-ink/10 rounded-2xl p-8 shadow-sm text-center">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="font-display text-2xl font-bold text-aday-ink mb-4">E-postanızı Kontrol Edin</h2>
          <p className="text-gray-600 mb-2">
            <strong>{email}</strong> adresine şifre sıfırlama talimatları gönderdik.
          </p>
          <p className="text-gray-500 text-sm mb-6">E-posta gelmezse spam klasörünü kontrol edin.</p>
          <Link to="/giris" className="inline-flex items-center text-aday-blue hover:text-aday-blue-dark font-medium">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Giriş Sayfasına Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <AdayLogo />
          <h1 className="font-display text-2xl font-bold text-aday-ink">Şifre Sıfırlama</h1>
          <p className="text-sm text-gray-500 mt-1">E-posta adresinize sıfırlama bağlantısı gönderelim.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-aday-ink/10 rounded-2xl p-6 space-y-4 shadow-sm">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              E-posta Adresi
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-aday-blue focus:border-aday-blue"
                placeholder="ornek@email.com"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center py-2.5 px-4 rounded-lg text-sm font-medium text-white bg-aday-blue hover:bg-aday-blue-dark disabled:opacity-50 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Gönderiliyor...
              </>
            ) : (
              'Sıfırlama Bağlantısı Gönder'
            )}
          </button>

          <div className="text-center">
            <Link to="/giris" className="inline-flex items-center text-sm text-gray-600 hover:text-aday-blue">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Giriş Sayfasına Dön
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
