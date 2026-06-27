import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle, Store } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { brandService } from '../../services/brandService';
import { BRAND_CATEGORIES } from '../../types/bilgiliBrand';
import BrandPaymentSection from '../../components/brands/BrandPaymentSection';
import Loading from '../../components/ui/Loading';

const STEPS = ['Marka Bilgileri', 'Sosyal Medya', 'Ticari Bilgiler', 'Ödeme & Dekont'];

const BrandApplication: React.FC = () => {
  const { user, profile } = useAuthStore();
  const [searchParams] = useSearchParams();
  const isPopupMode = searchParams.get('popup') === '1';
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [settings, setSettings] = useState({ listing_fee: 2500, receipt_note: '', applications_open: true });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    name: '',
    tagline: '',
    description: '',
    category: 'diger',
    website_url: '',
    instagram: '',
    linkedin: '',
    twitter: '',
    tiktok: '',
    trade_chamber: '',
    trade_registry_no: '',
    popup_market_participant: false,
    member_offer_title: '',
    member_offer_description: '',
    member_discount_code: '',
    member_offer_valid_until: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  useEffect(() => {
    brandService.getSettings().then((s) => {
      setSettings(s);
      if (isPopupMode) {
        setForm((prev) => ({ ...prev, popup_market_participant: true }));
      }
    }).catch(console.error).finally(() => setLoading(false));
  }, [isPopupMode]);

  const update = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const validateStep = (): string | null => {
    if (step === 0) {
      if (!form.name.trim()) return 'Marka adı zorunludur.';
      if (!form.description.trim()) return 'Marka açıklaması zorunludur.';
      if (form.description.trim().length < 50) return 'Açıklama en az 50 karakter olmalıdır.';
    }
    if (step === 2) {
      if (!form.trade_registry_no.trim()) return 'Ticaret sicil numarası zorunludur.';
      if (form.popup_market_participant === false) {
        // Pop-up is optional for vitrin-only, but user wanted portal required for pop-up
        // No error if not participating in pop-up
      }
    }
    if (step === 3) {
      if (!receiptFile) return 'Ödeme dekontu yüklemeniz zorunludur.';
    }
    return null;
  };

  const next = () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    setError(null);
    setStep((s) => Math.max(s - 1, 0));
  };

  const handleSubmit = async () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    if (!user || !receiptFile) return;

    setSubmitting(true);
    setError(null);
    try {
      let alumniProfile = profile;
      if (!alumniProfile) {
        const { data } = await supabase
          .from('alumni')
          .select('first_name, last_name, graduation_year, faculty, department, member_id')
          .eq('user_id', user.id)
          .maybeSingle();
        alumniProfile = data;
      }

      await brandService.submitApplication(
        user.id,
        {
          ...form,
          logoFile,
          coverFile,
          receiptFile,
        },
        alumniProfile || undefined
      );
      setSuccess(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Başvuru gönderilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading fullScreen />;

  const popupClosed =
    isPopupMode &&
    (!settings.popup_campaign_active || !settings.popup_brand_applications_open);

  if (popupClosed) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h1 className="text-xl font-bold text-gray-900">Pop-up Başvuruları Kapalı</h1>
          <p className="mt-2 text-gray-600">Pop-up market marka başvuruları şu an alınmamaktadır.</p>
          <Link to="/bilgili-markalar" className="mt-4 inline-block text-[#E30613] hover:underline">
            ← Bilgili Markalar
          </Link>
        </div>
      </div>
    );
  }

  if (!settings.applications_open && !isPopupMode) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h1 className="text-xl font-bold text-gray-900">Başvurular Kapalı</h1>
          <p className="mt-2 text-gray-600">Marka başvuruları şu an alınmamaktadır.</p>
          <Link to="/bilgili-markalar" className="mt-4 inline-block text-[#E30613] hover:underline">
            ← Bilgili Markalar
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-gray-900">Başvurunuz Alındı!</h1>
          <p className="mt-2 text-sm text-gray-600">
            Dekont ve marka bilgileriniz admin ekibimiz tarafından paralel olarak incelenecek.
            Onay sonrası markanız vitrinde yayınlanacaktır.
          </p>
          <Link
            to="/bilgili-markalar"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold"
          >
            Bilgili Markalar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <Link
          to="/bilgili-markalar"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#E30613] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Bilgili Markalar
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">
          {isPopupMode ? 'Pop-up Market — Yeni Marka Başvurusu' : 'Marka Başvurusu'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Başvuru ücreti: {Number(settings.listing_fee).toLocaleString('tr-TR')} TL (dernek bağışı)
        </p>

        {/* Step indicator */}
        <div className="mt-6 flex gap-1">
          {STEPS.map((label, i) => (
            <div key={label} className="flex-1">
              <div
                className={`h-1 rounded-full transition-colors ${
                  i <= step ? 'bg-[#E30613]' : 'bg-gray-200'
                }`}
              />
              <p className={`mt-1.5 text-[10px] sm:text-xs truncate ${i === step ? 'text-[#E30613] font-medium' : 'text-gray-400'}`}>
                {label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marka Adı *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm"
                  placeholder="Markanızın adı"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slogan</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => update('tagline', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sektör *</label>
                <select
                  value={form.category}
                  onChange={(e) => update('category', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm"
                >
                  {BRAND_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marka Hikâyesi / Açıklama *</label>
                <textarea
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  rows={5}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm"
                  placeholder="Markanızı tanıtın (min. 50 karakter)"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
                  <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kapak Görseli</label>
                  <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="text-sm" />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Web Sitesi</label>
                <input type="url" value={form.website_url} onChange={(e) => update('website_url', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm" placeholder="https://" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Instagram</label>
                <input type="text" value={form.instagram} onChange={(e) => update('instagram', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm" placeholder="@marka veya URL" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn</label>
                <input type="text" value={form.linkedin} onChange={(e) => update('linkedin', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm" />
              </div>
              <div className="border-t border-gray-100 pt-4 mt-4">
                <p className="text-sm font-semibold text-gray-800 mb-3">Mezunlara Özel Avantaj (opsiyonel)</p>
                <div className="space-y-3">
                  <input type="text" value={form.member_offer_title} onChange={(e) => update('member_offer_title', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm" placeholder="Kampanya başlığı" />
                  <textarea value={form.member_offer_description} onChange={(e) => update('member_offer_description', e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm" placeholder="Kampanya açıklaması" />
                  <input type="text" value={form.member_discount_code} onChange={(e) => update('member_discount_code', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm" placeholder="İndirim kodu" />
                  <input type="date" value={form.member_offer_valid_until} onChange={(e) => update('member_offer_valid_until', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bağlı Olduğu Ticaret Odası</label>
                <input type="text" value={form.trade_chamber} onChange={(e) => update('trade_chamber', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ticaret Sicil Numarası *</label>
                <input type="text" value={form.trade_registry_no} onChange={(e) => update('trade_registry_no', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm" />
                <p className="mt-1 text-xs text-gray-500">Sicil numarası yalnızca admin tarafından görülür, public sayfada paylaşılmaz.</p>
              </div>

              <div className="rounded-xl border border-red-100 bg-red-50/40 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.popup_market_participant}
                    onChange={(e) => !isPopupMode && update('popup_market_participant', e.target.checked)}
                    disabled={isPopupMode}
                    className="mt-1 rounded border-gray-300 text-[#E30613] focus:ring-[#E30613] disabled:opacity-70"
                  />
                  <div>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                      <Store className="w-4 h-4 text-[#E30613]" />
                      A Day Pop-Up Market&apos;te yer almak istiyorum
                    </span>
                    <p className="mt-1 text-xs text-gray-600">
                      Pop-up market katılımı için portal üzerinden başvuru zorunludur. Onay sonrası markanız pop-up katılımcıları arasında listelenecektir.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <BrandPaymentSection
              listingFee={settings.listing_fee}
              brandName={form.name}
              receiptNote={settings.receipt_note}
              selectedFile={receiptFile}
              onFileSelect={setReceiptFile}
            />
          )}

          {error && (
            <p className="mt-4 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="mt-6 flex justify-between gap-3">
            {step > 0 ? (
              <button type="button" onClick={back} className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Geri
              </button>
            ) : (
              <div />
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700">
                İleri
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? 'Gönderiliyor...' : 'Başvuruyu Tamamla'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrandApplication;
