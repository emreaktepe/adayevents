import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Clock, Plus, Store } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import { popupMarketService } from '../../services/popupMarketService';
import type { BilgiliBrand } from '../../types/bilgiliBrand';
import Loading from '../../components/ui/Loading';

const BrandPopupApplication: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [brands, setBrands] = useState<BilgiliBrand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [applicationsOpen, setApplicationsOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const settings = await brandService.getLegacySettings();
        const open = popupMarketService.isBrandApplicationsOpen(settings);
        setApplicationsOpen(open);

        if (open) {
          const userBrands = await brandService.getUserBrandsForPopup(user.id);
          setBrands(userBrands);
          const approved = userBrands.filter((b) => b.status === 'approved');
          if (approved.length === 1) {
            setSelectedBrandId(approved[0].id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const approvedBrands = brands.filter((b) => b.status === 'approved');
  const pendingBrands = brands.filter((b) => b.status === 'pending_review');

  const handleSubmit = async () => {
    if (!selectedBrandId) {
      setError('Lütfen bir marka seçin.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await brandService.submitPopupApplication(selectedBrandId, user.id);
      setSuccess(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Başvuru gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading fullScreen />;

  if (!applicationsOpen) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Store className="w-12 h-12 text-gray-300 mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-gray-900">Pop-up Başvuruları Kapalı</h1>
          <p className="mt-2 text-sm text-gray-600">
            Pop-up market marka başvuruları şu an alınmamaktadır.
          </p>
          <p className="mt-3 text-xs text-gray-500 leading-relaxed">
            Başvuruların açılması için pop-up marka etkinliğinin <strong>Yayında</strong> olması ve
            etkinlikte <strong>Marka başvuruları açık</strong> seçeneğinin işaretli olması gerekir.
            Alternatif olarak Admin → Markalar → Pop-up Market Kampanyası bölümünden
            &quot;Kampanya aktif&quot; ve &quot;Pop-up marka başvuruları açık&quot; tiklerini de açabilirsiniz.
          </p>
          <Link to="/markalar" className="mt-4 inline-block text-[#E30613] hover:underline">
            ← Marka Vitrini
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md bg-white rounded-2xl border p-8 shadow-sm">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-gray-900">Pop-up Başvurunuz Alındı!</h1>
          <p className="mt-2 text-sm text-gray-600">
            Admin ekibimiz başvurunuzu inceleyecek. Onay sonrası pop-up katılımcıları listesinde yer alacaksınız.
          </p>
          <Link
            to="/markalar"
            className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold"
          >
            Marka Vitrini
          </Link>
        </div>
      </div>
    );
  }

  if (approvedBrands.length === 0 && pendingBrands.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-lg mx-auto text-center">
          <Link
            to="/markalar"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#E30613] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Marka Vitrini
          </Link>
          <Store className="w-12 h-12 text-[#E30613] mx-auto" />
          <h1 className="mt-4 text-2xl font-bold text-gray-900">Pop-up Market Başvurusu</h1>
          <p className="mt-2 text-sm text-gray-600">
            Pop-up markete katılmak için önce markanızı sisteme kaydetmeniz gerekir.
          </p>
          <button
            type="button"
            onClick={() => navigate('/marka-basvur')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700"
          >
            <Plus className="w-4 h-4" />
            Yeni Marka Başvurusu Yap
          </button>
        </div>
      </div>
    );
  }

  if (approvedBrands.length === 0 && pendingBrands.length > 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md bg-white rounded-2xl border p-8">
          <Clock className="w-12 h-12 text-amber-500 mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-gray-900">Marka Başvurunuz İnceleniyor</h1>
          <p className="mt-2 text-sm text-gray-600">
            Markanız onaylandıktan sonra pop-up market başvurusu yapabilirsiniz.
          </p>
          <ul className="mt-4 text-sm text-gray-500 space-y-1">
            {pendingBrands.map((b) => (
              <li key={b.id}>{b.name} — beklemede</li>
            ))}
          </ul>
          <Link to="/markalar" className="mt-6 inline-block text-[#E30613] hover:underline">
            ← Marka Vitrini
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        <Link
          to="/markalar"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#E30613] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Marka Vitrini
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">Pop-up Market Başvurusu</h1>
        <p className="mt-1 text-sm text-gray-500">
          Pop-up markete hangi markanızla katılacağınızı seçin.
        </p>

        <div className="mt-6 space-y-3">
          {approvedBrands.map((brand) => {
            const disabled =
              brand.popup_application_status === 'approved' ||
              brand.popup_application_status === 'pending';
            const statusLabel =
              brand.popup_application_status === 'approved'
                ? 'Zaten pop-up katılımcısı'
                : brand.popup_application_status === 'pending'
                  ? 'Başvuru inceleniyor'
                  : brand.popup_application_status === 'rejected'
                    ? 'Önceki başvuru reddedildi — tekrar deneyebilirsiniz'
                    : null;

            return (
              <label
                key={brand.id}
                className={`block rounded-xl border p-4 cursor-pointer transition-colors ${
                  selectedBrandId === brand.id
                    ? 'border-[#E30613] bg-red-50/40'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="brand"
                    value={brand.id}
                    checked={selectedBrandId === brand.id}
                    disabled={disabled}
                    onChange={() => setSelectedBrandId(brand.id)}
                    className="mt-1 text-[#E30613]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">{brand.name}</p>
                    {brand.tagline && (
                      <p className="text-sm text-gray-500 truncate">{brand.tagline}</p>
                    )}
                    {statusLabel && (
                      <p className="mt-1 text-xs text-amber-600">{statusLabel}</p>
                    )}
                  </div>
                  {brand.logo_url && (
                    <img src={brand.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !selectedBrandId}
            className="flex-1 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
          >
            {submitting ? 'Gönderiliyor...' : 'Pop-up Başvurusunu Gönder'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/marka-basvur')}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Yeni Marka Ekle
          </button>
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Mevcut onaylı markanız için ek ödeme gerekmez. Yeni marka eklemek 2.500 TL bağış + dekont gerektirir.
        </p>
      </div>
    </div>
  );
};

export default BrandPopupApplication;
