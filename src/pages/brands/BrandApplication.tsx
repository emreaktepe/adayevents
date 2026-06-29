import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import { BRAND_CATEGORIES } from '../../types/brand';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import toast from 'react-hot-toast';

const STEPS = ['Marka Bilgileri', 'Sosyal & Ticari', 'Ödeme'];

const BrandApplication: React.FC = () => {
  const { supabaseUser } = useAuthStore();
  const userId = (supabaseUser as { id?: string })?.id;
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [feeEnabled, setFeeEnabled] = useState(false);
  const [listingFee, setListingFee] = useState(2500);
  const [receiptNote, setReceiptNote] = useState('');
  const [form, setForm] = useState({
    name: '', tagline: '', description: '', category: 'diger',
    website_url: '', instagram: '', linkedin: '', twitter: '', tiktok: '',
    trade_chamber: '', trade_registry_no: '', founder_name: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const MIN_DESCRIPTION_LENGTH = 50;

  useEffect(() => {
    brandService.getSettings().then((s) => {
      setFeeEnabled(s.brand_listing_fee_enabled);
      setListingFee(s.brand_listing_fee);
      setReceiptNote(s.receipt_note || '');
    }).finally(() => setLoading(false));
  }, []);

  const steps = feeEnabled ? STEPS : STEPS.slice(0, 2);
  const update = (key: string, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const validate = (): string | null => {
    if (step === 0) {
      if (!form.name.trim()) return 'Marka adı zorunludur.';
      if (!form.description.trim()) return 'Marka açıklaması zorunludur.';
      if (form.description.trim().length < MIN_DESCRIPTION_LENGTH) {
        return `Açıklama en az ${MIN_DESCRIPTION_LENGTH} karakter olmalıdır (${form.description.trim().length}/${MIN_DESCRIPTION_LENGTH}).`;
      }
    }
    if (feeEnabled && step === 2 && !receiptFile) return 'Dekont yüklemeniz gerekiyor.';
    return null;
  };

  const goNext = () => {
    const err = validate();
    if (err) {
      setFieldError(err);
      toast.error(err);
      return;
    }
    setFieldError(null);
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) {
      setFieldError(err);
      toast.error(err);
      return;
    }
    if (!userId) return;
    setSubmitting(true);
    try {
      await brandService.submitApplication(userId, { ...form, logoFile, coverFile, receiptFile: receiptFile || undefined });
      setSuccess(true);
      toast.success('Başvurunuz alındı!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Başvuru gönderilemedi');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;
  if (success) return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="font-display text-2xl font-bold">Başvuru Alındı!</h2>
        <p className="text-gray-600 mt-2">Markanız admin onayından sonra vitrinde yayınlanacak.</p>
        <Link to="/panel" className="mt-6 inline-block"><Button>Panele Dön</Button></Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-aday-cream py-10 px-4">
      <div className="max-w-xl mx-auto">
        <Link to="/panel" className="flex items-center gap-1 text-sm text-aday-blue hover:underline mb-6">
          <ArrowLeft className="w-4 h-4" /> Panele Dön
        </Link>
        <h1 className="font-display text-2xl font-bold text-aday-ink">Marka Başvurusu</h1>

        <div className="flex gap-2 mt-6 mb-8">
          {steps.map((s, i) => (
            <div key={s} className={`flex-1 h-1 rounded-full ${i <= step ? 'bg-aday-blue' : 'bg-gray-200'}`} />
          ))}
        </div>

        <div className="bg-white border border-aday-ink/10 rounded-2xl p-6 space-y-4">
          {step === 0 && (
            <>
              <input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Marka Adı *" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <input value={form.tagline} onChange={(e) => update('tagline', e.target.value)} placeholder="Slogan" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <textarea
                value={form.description}
                onChange={(e) => {
                  update('description', e.target.value);
                  if (fieldError) setFieldError(null);
                }}
                rows={4}
                placeholder="Marka açıklaması (min 50 karakter) *"
                className={`w-full px-3 py-2 rounded-lg border ${
                  form.description.trim().length > 0 && form.description.trim().length < MIN_DESCRIPTION_LENGTH
                    ? 'border-aday-red/50'
                    : 'border-aday-ink/15'
                }`}
              />
              <p className={`text-xs ${
                form.description.trim().length >= MIN_DESCRIPTION_LENGTH ? 'text-green-600' : 'text-gray-500'
              }`}>
                {form.description.trim().length}/{MIN_DESCRIPTION_LENGTH} karakter
              </p>
              <select value={form.category} onChange={(e) => update('category', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-aday-ink/15">
                {BRAND_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <input value={form.founder_name} onChange={(e) => update('founder_name', e.target.value)} placeholder="Kurucu adı" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">Logo<input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="mt-1 w-full text-xs" /></label>
                <label className="text-sm">Kapak<input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="mt-1 w-full text-xs" /></label>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <input value={form.website_url} onChange={(e) => update('website_url', e.target.value)} placeholder="Website" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <input value={form.instagram} onChange={(e) => update('instagram', e.target.value)} placeholder="Instagram" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <input value={form.tiktok} onChange={(e) => update('tiktok', e.target.value)} placeholder="TikTok" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <input value={form.trade_chamber} onChange={(e) => update('trade_chamber', e.target.value)} placeholder="Ticaret Odası" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
              <input value={form.trade_registry_no} onChange={(e) => update('trade_registry_no', e.target.value)} placeholder="Ticaret Sicil No" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
            </>
          )}
          {feeEnabled && step === 2 && (
            <>
              <p className="text-sm text-gray-600">Liste ücreti: <strong>{listingFee} TL</strong></p>
              {receiptNote && <p className="text-xs text-gray-500">{receiptNote}</p>}
              <label className="text-sm block">Dekont Yükle *<input type="file" accept="image/*,.pdf" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} className="mt-1 w-full text-xs" /></label>
            </>
          )}
        </div>

        {fieldError && (
          <p className="mt-4 text-sm text-aday-red bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {fieldError}
          </p>
        )}

        <div className="flex justify-between mt-6">
          {step > 0 ? (
            <Button variant="outline" onClick={() => { setFieldError(null); setStep(step - 1); }} leftIcon={<ArrowLeft className="w-4 h-4" />}>Geri</Button>
          ) : <div />}
          {step < steps.length - 1 ? (
            <Button onClick={goNext} rightIcon={<ArrowRight className="w-4 h-4" />}>İleri</Button>
          ) : (
            <Button onClick={handleSubmit} isLoading={submitting}>Başvuruyu Gönder</Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BrandApplication;
