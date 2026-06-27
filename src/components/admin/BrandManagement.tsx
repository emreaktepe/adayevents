import React, { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import { popupMarketService } from '../../services/popupMarketService';
import type { BilgiliBrand, BilgiliBrandSettings } from '../../types/bilgiliBrand';
import {
  Calendar,
  Check,
  CheckCircle,
  Clock,
  ExternalLink,
  Eye,
  Info,
  Receipt,
  Search,
  Sparkles,
  Store,
  X,
  XCircle,
} from 'lucide-react';

const CAMPAIGN_TOGGLE_HINTS: Record<string, string> = {
  popup_campaign_active:
    'Pop-up market modülünün ana anahtarı. Kapalıyken diğer tikler devre dışı kalır ve pop-up ile ilgili hiçbir özellik sitede aktif olmaz.',
  popup_cta_visible:
    'Bilgili Markalar sayfasında pop-up başvuru bandı (CTA) gösterilir. Kampanya aktif ve pop-up başvuruları açık olmalıdır.',
  popup_brand_applications_open:
    'Marka sahipleri pop-up market\'e başvurabilir (/bilgili-markalar/pop-up-basvur). Kapalıyken başvuru sayfası erişime kapanır.',
  applications_open:
    'Pop-up\'tan bağımsız genel vitrin başvurusu (2.500 TL + dekont). Yeni marka eklemek isteyenler için.',
  popup_brand_event_active:
    'Etkinlikler sayfasında marka sahiplerine yönelik pop-up etkinliği listelenir. Kapalıyken gizlenir, silinmez.',
  popup_public_event_active:
    'Etkinlikler sayfasında herkese açık ziyaretçi pop-up etkinliği listelenir. Kayıt ve kontenjan bu etkinlik üzerinden yönetilir.',
};

const FieldHint: React.FC<{ text: string }> = ({ text }) => (
  <span
    className="relative group inline-flex shrink-0 ml-0.5 align-middle"
    onMouseDown={(e) => e.preventDefault()}
    onClick={(e) => e.preventDefault()}
  >
    <Info className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600 cursor-help" aria-hidden />
    <span
      role="tooltip"
      className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-50 w-60 px-2.5 py-2 rounded-lg bg-gray-900 text-white text-xs leading-snug opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity shadow-lg"
    >
      {text}
    </span>
  </span>
);

interface BrandManagementProps {
  initialStatusFilter?: string;
  onPendingPopupChange?: (count: number) => void;
}

const FILTER_OPTIONS = [
  { value: 'pending_review', label: 'Vitrin Bekleyen', countKey: 'pending_review' as const },
  { value: 'popup_pending', label: 'Pop-up Bekleyen', countKey: 'popup_pending' as const },
  { value: 'approved', label: 'Onaylı', countKey: 'approved' as const },
  { value: 'rejected', label: 'Reddedilen', countKey: 'rejected' as const },
  { value: 'all', label: 'Tümü', countKey: null },
];

const BrandManagement: React.FC<BrandManagementProps> = ({
  initialStatusFilter,
  onPendingPopupChange,
}) => {
  const { user } = useAuthStore();
  const [brands, setBrands] = useState<BilgiliBrand[]>([]);
  const [settings, setSettings] = useState<BilgiliBrandSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [mainTab, setMainTab] = useState<'queue' | 'settings'>('queue');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'pending_review');
  const [filterCounts, setFilterCounts] = useState({
    pending_review: 0,
    popup_pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 50;
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<BilgiliBrand | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showPopupRejectModal, setShowPopupRejectModal] = useState(false);
  const [popupRejectReason, setPopupRejectReason] = useState('');
  const [popupRejectBrandId, setPopupRejectBrandId] = useState<string | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [feeInput, setFeeInput] = useState('2500');
  const [savingSettings, setSavingSettings] = useState(false);
  const [draftOnDeactivate, setDraftOnDeactivate] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    popup_campaign_title: 'A Day Pop-Up Market',
    popup_campaign_dates: '',
    start_date: '',
    end_date: '',
    location: 'İstanbul',
    venue: '',
    image_url: '',
    max_attendees: '',
  });
  const [campaignDraft, setCampaignDraft] = useState<Partial<BilgiliBrandSettings>>({});
  const [creatingEvents, setCreatingEvents] = useState(false);

  const fetchData = async (p = page) => {
    setLoading(true);
    try {
      const [brandResult, settingsData, counts] = await Promise.all([
        brandService.getAllBrandsForAdmin(statusFilter === 'all' ? undefined : statusFilter, undefined, {
          page: p,
          pageSize: PAGE_SIZE,
          search: searchTerm,
        }),
        brandService.getSettings(),
        brandService.getAdminBrandCounts(),
      ]);
      setBrands(brandResult.brands);
      setTotalCount(brandResult.totalCount);
      setPage(p);
      setSettings(settingsData);
      setFilterCounts(counts);
      onPendingPopupChange?.(counts.popup_pending);
      setFeeInput(String(settingsData.listing_fee));
      setCampaignDraft({
        popup_campaign_active: settingsData.popup_campaign_active,
        popup_cta_visible: settingsData.popup_cta_visible,
        popup_brand_applications_open: settingsData.popup_brand_applications_open,
        applications_open: settingsData.applications_open,
        popup_brand_event_active: settingsData.popup_brand_event_active,
        popup_public_event_active: settingsData.popup_public_event_active,
      });
      setCampaignForm((prev) => ({
        ...prev,
        popup_campaign_title: settingsData.popup_campaign_title || 'A Day Pop-Up Market',
        popup_campaign_dates: settingsData.popup_campaign_dates || '',
      }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
  }, [statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(page);
    }, searchTerm ? 350 : 0);
    return () => clearTimeout(timer);
  }, [statusFilter, page, searchTerm]);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
      setMainTab('queue');
    }
  }, [initialStatusFilter]);

  const openPopupRejectModal = (brandId: string) => {
    setPopupRejectBrandId(brandId);
    setPopupRejectReason('');
    setShowPopupRejectModal(true);
  };

  const handleRejectPopup = async () => {
    if (!popupRejectBrandId || !popupRejectReason.trim()) return;
    setActionLoading(popupRejectBrandId);
    try {
      await brandService.rejectPopupApplication(popupRejectBrandId, popupRejectReason.trim());
      setShowPopupRejectModal(false);
      setPopupRejectBrandId(null);
      setPopupRejectReason('');
      setSelectedBrand(null);
      await fetchData();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Pop-up reddi başarısız.');
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (value?: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const filtered = brands;

  const handleApprove = async (brandId: string) => {
    if (!user) return;
    setActionLoading(brandId);
    try {
      await brandService.approveBrand(brandId, user.id);
      await fetchData();
      setSelectedBrand(null);
    } catch (err) {
      alert('Onay sırasında hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!selectedBrand || !rejectReason.trim()) return;
    setActionLoading(selectedBrand.id);
    try {
      await brandService.rejectBrand(selectedBrand.id, rejectReason.trim());
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedBrand(null);
      await fetchData();
    } catch {
      alert('Red sırasında hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const viewReceipt = async (path: string) => {
    const url = await brandService.getReceiptSignedUrl(path);
    if (url) {
      setReceiptUrl(url);
    } else {
      alert('Dekont açılamadı.');
    }
  };

  const saveSettings = async () => {
    if (!user) return;
    setSavingSettings(true);
    try {
      await brandService.updateSettings({ listing_fee: Number(feeInput) || 2500 }, user.id);
      await fetchData();
      alert('Ayarlar kaydedildi.');
    } catch {
      alert('Ayarlar kaydedilemedi.');
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleCampaign = (key: keyof BilgiliBrandSettings, value: boolean) => {
    setCampaignDraft((prev) => ({ ...prev, [key]: value }));
  };

  const saveCampaignSettings = async () => {
    if (!user) return;
    setSavingSettings(true);
    try {
      await popupMarketService.saveCampaignSettings(
        user.id,
        {
          ...campaignDraft,
          popup_campaign_title: campaignForm.popup_campaign_title,
          popup_campaign_dates: campaignForm.popup_campaign_dates || null,
        },
        draftOnDeactivate
      );
      await fetchData();
      alert('Kampanya ayarları kaydedildi.');
    } catch {
      alert('Kampanya ayarları kaydedilemedi.');
    } finally {
      setSavingSettings(false);
    }
  };

  const createBrandEvent = async () => {
    if (!user || !campaignForm.start_date) {
      alert('Başlangıç tarihi zorunludur.');
      return;
    }
    setCreatingEvents(true);
    try {
      const eventId = await popupMarketService.createOrUpdateBrandOwnerEvent(
        user.id,
        {
          campaignTitle: campaignForm.popup_campaign_title,
          campaignDates: campaignForm.popup_campaign_dates,
          start_date: campaignForm.start_date,
          end_date: campaignForm.end_date || campaignForm.start_date,
          location: campaignForm.location,
          venue: campaignForm.venue,
          image_url: campaignForm.image_url || undefined,
        },
        settings?.popup_brand_event_id
      );
      await brandService.updateSettings(
        { popup_brand_event_id: eventId, popup_brand_event_active: true },
        user.id
      );
      await fetchData();
      alert('Marka sahipleri etkinliği oluşturuldu/güncellendi.');
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Etkinlik oluşturulamadı.');
    } finally {
      setCreatingEvents(false);
    }
  };

  const createPublicEvent = async () => {
    if (!user || !campaignForm.start_date) {
      alert('Başlangıç tarihi zorunludur.');
      return;
    }
    setCreatingEvents(true);
    try {
      const eventId = await popupMarketService.createOrUpdatePublicVisitorEvent(
        user.id,
        {
          campaignTitle: campaignForm.popup_campaign_title,
          campaignDates: campaignForm.popup_campaign_dates,
          start_date: campaignForm.start_date,
          end_date: campaignForm.end_date || campaignForm.start_date,
          location: campaignForm.location,
          venue: campaignForm.venue,
          image_url: campaignForm.image_url || undefined,
          max_attendees: campaignForm.max_attendees ? Number(campaignForm.max_attendees) : null,
        },
        settings?.popup_public_event_id
      );
      await brandService.updateSettings(
        { popup_public_event_id: eventId, popup_public_event_active: true },
        user.id
      );
      await fetchData();
      alert('Ziyaretçi etkinliği oluşturuldu/güncellendi.');
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Etkinlik oluşturulamadı.');
    } finally {
      setCreatingEvents(false);
    }
  };

  const handleApprovePopup = async (brandId: string) => {
    setActionLoading(brandId);
    try {
      await brandService.approvePopupApplication(brandId);
      setSelectedBrand(null);
      await fetchData();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Pop-up onayı başarısız.');
    } finally {
      setActionLoading(null);
    }
  };

  const renderSettingsTab = () => (
    <>
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Başvuru Ayarları</h3>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Başvuru Ücreti (TL)</label>
            <input
              type="number"
              value={feeInput}
              onChange={(e) => setFeeInput(e.target.value)}
              className="w-32 px-3 py-2 rounded-lg border border-gray-200 text-sm"
              min={0}
              step={100}
            />
          </div>
          <button
            type="button"
            onClick={saveSettings}
            disabled={savingSettings}
            className="px-4 py-2 rounded-lg bg-[#E30613] text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60"
          >
            {savingSettings ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
          {settings && (
            <p className="text-xs text-gray-400">
              Mevcut: {Number(settings.listing_fee).toLocaleString('tr-TR')} TL
            </p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
        <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
          <Store className="w-4 h-4 text-[#E30613]" />
          Pop-up Market Kampanyası
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { key: 'popup_campaign_active' as const, label: 'Kampanya aktif' },
            { key: 'popup_cta_visible' as const, label: 'CTA bandı görünür' },
            { key: 'popup_brand_applications_open' as const, label: 'Pop-up marka başvuruları açık' },
            { key: 'applications_open' as const, label: 'Genel marka başvuruları açık' },
            { key: 'popup_brand_event_active' as const, label: 'Marka etkinliği aktif' },
            { key: 'popup_public_event_active' as const, label: 'Ziyaretçi etkinliği aktif' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={!!campaignDraft[key]}
                onChange={(e) => toggleCampaign(key, e.target.checked)}
                disabled={key !== 'popup_campaign_active' && !campaignDraft.popup_campaign_active}
                className="rounded border-gray-300 text-[#E30613]"
              />
              <span className="flex items-center gap-1">
                {label}
                <FieldHint text={CAMPAIGN_TOGGLE_HINTS[key]} />
              </span>
            </label>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={draftOnDeactivate}
            onChange={(e) => setDraftOnDeactivate(e.target.checked)}
            className="rounded border-gray-300"
          />
          <span className="flex items-center gap-1">
            Kapatıldığında bağlı etkinlikleri taslak yap
            <FieldHint text="Kampanya veya etkinlik tikleri kapatılıp ayarlar kaydedildiğinde, bağlı etkinlikler otomatik olarak taslak (draft) durumuna alınır ve sitede yayınlanmaz." />
          </span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
          <input
            type="text"
            placeholder="Kampanya adı"
            value={campaignForm.popup_campaign_title}
            onChange={(e) => setCampaignForm({ ...campaignForm, popup_campaign_title: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="text"
            placeholder="Tarih metni (ör. Eylül 2025)"
            value={campaignForm.popup_campaign_dates}
            onChange={(e) => setCampaignForm({ ...campaignForm, popup_campaign_dates: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="datetime-local"
            value={campaignForm.start_date}
            onChange={(e) => setCampaignForm({ ...campaignForm, start_date: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="datetime-local"
            placeholder="Bitiş"
            value={campaignForm.end_date}
            onChange={(e) => setCampaignForm({ ...campaignForm, end_date: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="text"
            placeholder="Konum"
            value={campaignForm.location}
            onChange={(e) => setCampaignForm({ ...campaignForm, location: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="text"
            placeholder="Mekan"
            value={campaignForm.venue}
            onChange={(e) => setCampaignForm({ ...campaignForm, venue: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="number"
            placeholder="Ziyaretçi kontenjanı"
            value={campaignForm.max_attendees}
            onChange={(e) => setCampaignForm({ ...campaignForm, max_attendees: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
          <input
            type="url"
            placeholder="Görsel URL (opsiyonel)"
            value={campaignForm.image_url}
            onChange={(e) => setCampaignForm({ ...campaignForm, image_url: e.target.value })}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={saveCampaignSettings}
            disabled={savingSettings}
            className="px-4 py-2 rounded-lg bg-[#E30613] text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60"
          >
            Kampanya Ayarlarını Kaydet
          </button>
          <button
            type="button"
            onClick={createBrandEvent}
            disabled={creatingEvents}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
          >
            <Calendar className="w-3.5 h-3.5 inline mr-1" />
            Marka Etkinliği Oluştur/Güncelle
          </button>
          <button
            type="button"
            onClick={createPublicEvent}
            disabled={creatingEvents}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
          >
            <Calendar className="w-3.5 h-3.5 inline mr-1" />
            Ziyaretçi Etkinliği Oluştur/Güncelle
          </button>
        </div>

        {settings && (settings.popup_brand_event_id || settings.popup_public_event_id) && (
          <p className="text-xs text-gray-500">
            Bağlı etkinlikler:{' '}
            {settings.popup_brand_event_id && (
              <a href={`/events?event=${settings.popup_brand_event_id}`} className="text-[#E30613] hover:underline mr-2">
                Marka etkinliği
              </a>
            )}
            {settings.popup_public_event_id && (
              <a href={`/events?event=${settings.popup_public_event_id}`} className="text-[#E30613] hover:underline">
                Ziyaretçi etkinliği
              </a>
            )}
          </p>
        )}
      </div>
    </>
  );

  const renderQueueTab = () => (
    <>
      {filterCounts.popup_pending > 0 && statusFilter !== 'popup_pending' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-amber-800">
            <span className="font-semibold">{filterCounts.popup_pending} pop-up başvurusu</span> inceleme bekliyor.
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('popup_pending')}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 whitespace-nowrap"
          >
            Pop-up Kuyruğunu Gör
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((f) => {
          const count = f.countKey ? filterCounts[f.countKey] : null;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === f.value
                  ? 'bg-[#E30613] text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {f.label}
              {count !== null && count > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full text-xs font-bold ${
                    statusFilter === f.value ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Marka ara..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-sm"
        />
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Yükleniyor...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Store className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-500">Bu filtrede marka bulunamadı.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Marka</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Vitrin</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Pop-up</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Başvuru</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((brand) => {
                  const isPopupPending = brand.popup_application_status === 'pending';
                  return (
                  <tr
                    key={brand.id}
                    className={`hover:bg-gray-50/50 ${isPopupPending ? 'bg-amber-50/60' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{brand.name}</p>
                      <p className="text-xs text-gray-500">{brand.founder_name}</p>
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(brand.status)}</td>
                    <td className="px-4 py-3">{getPopupStatusBadge(brand.popup_application_status)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(brand.updated_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedBrand(brand)}
                          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
                          title="Detay"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {brand.receipt_file_path && (
                          <button
                            type="button"
                            onClick={() => viewReceipt(brand.receipt_file_path!)}
                            className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50"
                            title="Dekont"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                        )}
                        {brand.status === 'pending_review' && (
                          <>
                            <button
                              type="button"
                              disabled={actionLoading === brand.id}
                              onClick={() => handleApprove(brand.id)}
                              className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 disabled:opacity-50"
                              title="Vitrin onayla"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBrand(brand);
                                setShowRejectModal(true);
                              }}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                              title="Vitrin reddet"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {isPopupPending && brand.status === 'approved' && (
                          <>
                            <button
                              type="button"
                              disabled={actionLoading === brand.id}
                              onClick={() => handleApprovePopup(brand.id)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 disabled:opacity-50"
                              title="Pop-up onayla"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openPopupRejectModal(brand.id)}
                              className="p-1.5 rounded-lg text-orange-600 hover:bg-orange-50"
                              title="Pop-up reddet"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {brand.status === 'approved' && (
                          <button
                            type="button"
                            onClick={() => brandService.toggleFeatured(brand.id, !brand.is_featured).then(fetchData)}
                            className={`p-1.5 rounded-lg ${brand.is_featured ? 'text-amber-500 bg-amber-50' : 'text-gray-400 hover:bg-gray-100'}`}
                            title="Öne çıkar"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalCount > PAGE_SIZE && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm text-gray-600">
              <span>
                {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} / {totalCount}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-50"
                >
                  Önceki
                </button>
                <button
                  type="button"
                  disabled={(page + 1) * PAGE_SIZE >= totalCount}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-50"
                >
                  Sonraki
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );

  const getPopupStatusBadge = (status?: string) => {
    const map: Record<string, { cls: string; label: string }> = {
      none: { cls: 'text-gray-400', label: '—' },
      pending: { cls: 'text-amber-600', label: 'Pop-up bekliyor' },
      approved: { cls: 'text-green-600', label: 'Pop-up onaylı' },
      rejected: { cls: 'text-red-600', label: 'Pop-up red' },
    };
    const s = map[status || 'none'] || map.none;
    return <span className={`text-xs font-medium ${s.cls}`}>{s.label}</span>;
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { icon: React.ReactNode; cls: string; label: string }> = {
      pending_review: { icon: <Clock className="w-3 h-3" />, cls: 'bg-amber-100 text-amber-700', label: 'İnceleme Bekliyor' },
      approved: { icon: <CheckCircle className="w-3 h-3" />, cls: 'bg-green-100 text-green-700', label: 'Onaylı' },
      rejected: { icon: <XCircle className="w-3 h-3" />, cls: 'bg-red-100 text-red-700', label: 'Reddedildi' },
      suspended: { icon: <X className="w-3 h-3" />, cls: 'bg-gray-100 text-gray-700', label: 'Askıda' },
    };
    const s = map[status] || { icon: null, cls: 'bg-gray-100 text-gray-600', label: status };
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>
        {s.icon}
        {s.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Bilgili Markalar</h2>
          <p className="text-sm text-gray-500">Marka başvurularını inceleyin ve vitrin ayarlarını yönetin</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setMainTab('queue')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            mainTab === 'queue'
              ? 'border-[#E30613] text-[#E30613]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Başvuru Kuyruğu
          {filterCounts.popup_pending > 0 && (
            <span className="ml-1.5 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
              {filterCounts.popup_pending}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setMainTab('settings')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            mainTab === 'settings'
              ? 'border-[#E30613] text-[#E30613]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Kampanya &amp; Ayarlar
        </button>
      </div>

      {mainTab === 'queue' ? renderQueueTab() : renderSettingsTab()}

      {/* Detail modal */}
      {selectedBrand && !showRejectModal && !showPopupRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-gray-900">{selectedBrand.name}</h3>
              <button type="button" onClick={() => setSelectedBrand(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                {getStatusBadge(selectedBrand.status)}
                {getPopupStatusBadge(selectedBrand.popup_application_status)}
              </div>
              <p><span className="font-medium">Açıklama:</span> {selectedBrand.description}</p>
              <p><span className="font-medium">Sicil No:</span> {selectedBrand.trade_registry_no || '—'}</p>
              <p><span className="font-medium">Ticaret Odası:</span> {selectedBrand.trade_chamber || '—'}</p>
              <p><span className="font-medium">Bağış:</span> {Number(selectedBrand.listing_fee || 0).toLocaleString('tr-TR')} TL</p>
              <p><span className="font-medium">Son güncelleme:</span> {formatDate(selectedBrand.updated_at)}</p>
              {selectedBrand.status === 'approved' && (
                <a
                  href={`/bilgili-markalar?brand=${selectedBrand.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#E30613] hover:underline"
                >
                  Vitrinde gör <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {selectedBrand.popup_application_status === 'pending' &&
              selectedBrand.status === 'pending_review' && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                Önce vitrin onayı gerekir; pop-up işlemi vitrin onayından sonra aktif olur.
              </div>
            )}

            {selectedBrand.status === 'pending_review' && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleApprove(selectedBrand.id)}
                  disabled={actionLoading === selectedBrand.id}
                  className="flex-1 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700"
                >
                  Vitrin Onayla
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectModal(true)}
                  className="flex-1 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50"
                >
                  Vitrin Reddet
                </button>
              </div>
            )}

            {selectedBrand.popup_application_status === 'pending' &&
              selectedBrand.status === 'approved' && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleApprovePopup(selectedBrand.id)}
                  disabled={actionLoading === selectedBrand.id}
                  className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
                >
                  Pop-up Onayla
                </button>
                <button
                  type="button"
                  onClick={() => openPopupRejectModal(selectedBrand.id)}
                  className="flex-1 py-2 rounded-lg border border-orange-200 text-orange-600 text-sm font-medium hover:bg-orange-50"
                >
                  Pop-up Reddet
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Brand reject modal */}
      {showRejectModal && selectedBrand && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900">Vitrin Başvurusunu Reddet</h3>
            <p className="mt-1 text-sm text-gray-500">{selectedBrand.name}</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              className="mt-4 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
              placeholder="Red gerekçesi..."
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                className="flex-1 py-2 rounded-lg border border-gray-200 text-sm"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={!rejectReason.trim() || actionLoading === selectedBrand.id}
                className="flex-1 py-2 rounded-lg bg-red-600 text-white text-sm font-medium disabled:opacity-60"
              >
                Reddet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up reject modal */}
      {showPopupRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900">Pop-up Başvurusunu Reddet</h3>
            <p className="mt-1 text-sm text-gray-500">
              {brands.find((b) => b.id === popupRejectBrandId)?.name || selectedBrand?.name}
            </p>
            <textarea
              value={popupRejectReason}
              onChange={(e) => setPopupRejectReason(e.target.value)}
              rows={3}
              className="mt-4 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
              placeholder="Red gerekçesi (marka sahibine gösterilir)..."
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowPopupRejectModal(false);
                  setPopupRejectBrandId(null);
                  setPopupRejectReason('');
                }}
                className="flex-1 py-2 rounded-lg border border-gray-200 text-sm"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleRejectPopup}
                disabled={!popupRejectReason.trim() || actionLoading === popupRejectBrandId}
                className="flex-1 py-2 rounded-lg bg-orange-600 text-white text-sm font-medium disabled:opacity-60"
              >
                Pop-up Reddet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receiptUrl && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-auto p-4">
            <div className="flex justify-between mb-3">
              <h3 className="font-semibold">Ödeme Dekontu</h3>
              <button type="button" onClick={() => setReceiptUrl(null)} className="text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            {receiptUrl.match(/\.(jpg|jpeg|png|gif|webp)/i) ? (
              <img src={receiptUrl} alt="Dekont" className="max-w-full" />
            ) : (
              <iframe src={receiptUrl} className="w-full h-[70vh] border-0" title="Dekont" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BrandManagement;
