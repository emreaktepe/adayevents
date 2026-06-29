import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { memberService } from '../../services/memberService';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const SimpleMembershipForm: React.FC = () => {
  const navigate = useNavigate();
  const { supabaseUser, refreshProfile } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone: '', city: '', bio: '' });

  const update = (key: string, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) return toast.error('Ad soyad zorunludur.');
    if (!kvkkAccepted) return toast.error('KVKK metnini onaylamanız gerekiyor.');

    const userId = (supabaseUser as { id?: string })?.id;
    if (!userId) return toast.error('Oturum bulunamadı.');

    setSubmitting(true);
    try {
      await memberService.submitProfile(userId, form);
      await refreshProfile();
      toast.success('Başvurunuz alındı! Admin onayı bekleniyor.');
      navigate('/onay-bekliyor');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Başvuru gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-aday-blue text-white font-display font-bold text-sm shadow-sticker mb-4">
          A<br />DAY
        </div>
        <h1 className="font-display text-2xl font-bold text-aday-ink">Topluluğa Katıl</h1>
        <p className="text-gray-600 mt-2 text-sm">For Good People • For Cool Finds • For Kind Hearts</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-aday-ink/10 rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-aday-ink mb-1">Ad Soyad *</label>
          <input
            value={form.full_name}
            onChange={(e) => update('full_name', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-aday-ink/15 focus:outline-none focus:ring-2 focus:ring-aday-blue/30"
            placeholder="Adınız Soyadınız"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-aday-ink mb-1">Telefon</label>
          <input
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-aday-ink/15 focus:outline-none focus:ring-2 focus:ring-aday-blue/30"
            placeholder="05XX XXX XX XX"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-aday-ink mb-1">Şehir</label>
          <input
            value={form.city}
            onChange={(e) => update('city', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-aday-ink/15 focus:outline-none focus:ring-2 focus:ring-aday-blue/30"
            placeholder="İstanbul"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-aday-ink mb-1">Kendinizi tanıtın</label>
          <textarea
            value={form.bio}
            onChange={(e) => update('bio', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 rounded-lg border border-aday-ink/15 focus:outline-none focus:ring-2 focus:ring-aday-blue/30"
            placeholder="Tasarım, alışveriş ve topluluk hakkında kısa bir not..."
          />
        </div>
        <label className="flex items-start gap-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" checked={kvkkAccepted} onChange={(e) => setKvkkAccepted(e.target.checked)} className="mt-1" />
          <span>Kişisel verilerimin A DAY Events platformu kapsamında işlenmesini kabul ediyorum.</span>
        </label>
        <Button type="submit" fullWidth isLoading={submitting} className="shadow-sticker-sm">
          Başvuruyu Gönder
        </Button>
      </form>
    </div>
  );
};

export default SimpleMembershipForm;
