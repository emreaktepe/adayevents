import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import Button from '../../components/ui/Button';
import AuthShell from '../../components/auth/AuthShell';

const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setError('Şifreler eşleşmiyor.');
    if (password.length < 8) return setError('Şifre en az 8 karakter olmalı.');
    setError('');
    setLoading(true);
    try {
      const result = await register({ email, password });
      if ((result as { error?: unknown })?.error) throw (result as { error: Error }).error;
      navigate('/uyelik');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setLoading(false);
    }
  };

  const inputWrap =
    'flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl border border-aday-ink/15 bg-aday-cream/40 focus-within:border-aday-blue focus-within:bg-white focus-within:ring-2 focus-within:ring-aday-blue/20 transition-colors';
  const inputField = 'flex-1 bg-transparent text-sm text-aday-ink placeholder:text-gray-400 focus:outline-none';

  return (
    <AuthShell
      title="A DAY Events'e Katıl"
      subtitle="Tasarım ve alışveriş topluluğuna üye ol"
      footer={
        <>
          Zaten üye misin?{' '}
          <Link to="/giris" className="font-semibold text-aday-blue hover:underline">
            Giriş yap
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
        )}

        <label className={inputWrap}>
          <Mail className="w-4 h-4 text-aday-ink/40 flex-shrink-0" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-posta"
            required
            className={inputField}
          />
        </label>

        <label className={inputWrap}>
          <Lock className="w-4 h-4 text-aday-ink/40 flex-shrink-0" />
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifre (min 8 karakter)"
            required
            className={inputField}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="text-aday-ink/40 hover:text-aday-ink transition-colors"
            aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </label>

        <label className={inputWrap}>
          <Lock className="w-4 h-4 text-aday-ink/40 flex-shrink-0" />
          <input
            type={showPassword ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Şifre tekrar"
            required
            className={inputField}
          />
        </label>

        <Button type="submit" fullWidth isLoading={loading} className="shadow-sticker-sm">
          Kayıt Ol
        </Button>
      </form>
    </AuthShell>
  );
};

export default Register;
