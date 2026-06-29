import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Mail, MessageSquare, Phone, User } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { submitContactForm } from '../../services/contactFormService';
import type { ContactFormSource } from '../../types/contactForm';

const VALID_SOURCES: ContactFormSource[] = [
  'contact_form',
  'iletisim_page',
  'onboarding_tc_duplicate',
];

interface IletisimFormuProps {
  defaultSource?: ContactFormSource;
  backLink?: string;
  backLabel?: string;
  title?: string;
  subtitle?: string;
}

const IletisimFormuPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const kaynak = searchParams.get('kaynak');
  const source: ContactFormSource =
    kaynak && VALID_SOURCES.includes(kaynak as ContactFormSource)
      ? (kaynak as ContactFormSource)
      : 'contact_form';

  const isOnboarding = source === 'onboarding_tc_duplicate';

  return (
    <IletisimFormu
      defaultSource={source}
      backLink={isOnboarding ? '/onboarding' : '/kurumsal/iletisim'}
      backLabel={isOnboarding ? 'Başvuru formuna dön' : 'İletişim sayfasına dön'}
      subtitle={
        isOnboarding
          ? 'TC Kimlik No çakışması veya hesap sorunları için bize ulaşın'
          : 'Sorularınızı ve taleplerinizi bize iletin'
      }
    />
  );
};

const IletisimFormu: React.FC<IletisimFormuProps> = ({
  defaultSource = 'contact_form',
  backLink = '/kurumsal/iletisim',
  backLabel = 'İletişim sayfasına dön',
  title = 'İletişim Formu',
  subtitle = 'Sorularınızı ve taleplerinizi bize iletin',
}) => {
  const { supabaseUser } = useAuthStore();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState(supabaseUser?.email ?? '');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await submitContactForm(
        {
          firstName,
          lastName,
          email,
          phone,
          message,
          source: defaultSource,
        },
        supabaseUser?.id
      );
      setSuccess(true);
      setFirstName('');
      setLastName('');
      setPhone('');
      setMessage('');
      if (!supabaseUser?.email) setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Form gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 sm:px-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <CheckCircle className="h-14 w-14 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Mesajınız Alındı</h1>
          <p className="text-gray-600 text-sm mb-6">
            İletişim talebiniz kaydedildi. En kısa sürede size dönüş yapılacaktır.
          </p>
          <Link
            to={backLink}
            className="text-sm text-[#E30613] hover:underline"
          >
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-12 px-4 sm:px-6">
      <Link
        to={backLink}
        className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        {backLabel}
      </Link>

      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">{title}</h1>
        <p className="text-gray-500 text-sm">{subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-5"
      >
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <User className="h-4 w-4 inline mr-1 text-gray-400" />
              Ad *
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent text-sm"
              placeholder="Adınız"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Soyad *
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent text-sm"
              placeholder="Soyadınız"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Mail className="h-4 w-4 inline mr-1 text-gray-400" />
            E-posta *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent text-sm"
            placeholder="ornek@email.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Phone className="h-4 w-4 inline mr-1 text-gray-400" />
            Telefon
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent text-sm"
            placeholder="05XX XXX XX XX"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <MessageSquare className="h-4 w-4 inline mr-1 text-gray-400" />
            Mesajınız *
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            rows={5}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#E30613] focus:border-transparent text-sm resize-y"
            placeholder="Mesajınızı buraya yazın..."
          />
        </div>

        <Button
          type="submit"
          fullWidth
          isLoading={submitting}
          className="bg-[#E30613] hover:bg-red-700"
        >
          Gönder
        </Button>

        <p className="text-xs text-gray-400 text-center">
          Kişisel verileriniz yalnızca talebinize yanıt vermek amacıyla kullanılacaktır.
        </p>
      </form>
    </div>
  );
};

export default IletisimFormuPage;
