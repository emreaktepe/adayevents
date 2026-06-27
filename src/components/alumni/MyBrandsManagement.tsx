import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import type { BilgiliBrand, BilgiliBrandSettings, BrandOwnerUpdateInput, BilgiliBrandGalleryItem } from '../../types/bilgiliBrand';
import { BRAND_CATEGORIES, BRAND_GALLERY_MAX } from '../../types/bilgiliBrand';
import BrandGalleryGrid from '../brands/BrandGalleryGrid';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  Save,
  Store,
  X,
  XCircle,
} from 'lucide-react';

const STATUS_META: Record<
  BilgiliBrand['status'],
  { label: string; className: string; icon: React.ElementType }
> = {
  draft: { label: 'Taslak', className: 'bg-gray-100 text-gray-700', icon: Clock },
  pending_review: { label: 'İnceleniyor', className: 'bg-amber-100 text-amber-800', icon: Clock },
  approved: { label: 'Onaylı', className: 'bg-emerald-100 text-emerald-800', icon: CheckCircle },
  rejected: { label: 'Reddedildi', className: 'bg-red-100 text-red-800', icon: XCircle },
  suspended: { label: 'Askıya Alındı', className: 'bg-gray-200 text-gray-700', icon: AlertCircle },
};

const POPUP_STATUS_LABELS: Record<string, string> = {
  none: '',
  pending: 'Pop-up başvurusu inceleniyor',
  approved: 'Pop-up Market katılımcısı',
  rejected: 'Pop-up başvurusu reddedildi',
};

function brandToForm(brand: BilgiliBrand) {
  return {
    name: brand.name || '',
    tagline: brand.tagline || '',
    description: brand.description || '',
    category: brand.category || 'diger',
    website_url: brand.website_url || '',
    instagram: brand.instagram || '',
    linkedin: brand.linkedin || '',
    twitter: brand.twitter || '',
    tiktok: brand.tiktok || '',
    trade_chamber: brand.trade_chamber || '',
    trade_registry_no: brand.trade_registry_no || '',
    member_offer_title: brand.member_offer_title || '',
    member_offer_description: brand.member_offer_description || '',
    member_discount_code: brand.member_discount_code || '',
    member_offer_valid_until: brand.member_offer_valid_until?.slice(0, 10) || '',
    show_founder_name: brand.show_founder_name !== false,
  };
}

interface BrandEditPanelProps {
  brand: BilgiliBrand;
  onClose: () => void;
  onSaved: (brand: BilgiliBrand) => void;
}

const BrandEditPanel: React.FC<BrandEditPanelProps> = ({ brand, onClose, onSaved }) => {
  const { user } = useAuthStore();
  const isApproved = brand.status === 'approved';
  const isRejected = brand.status === 'rejected';
  const isSuspended = brand.status === 'suspended';

  const [form, setForm] = useState(() => brandToForm(brand));
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryItems, setGalleryItems] = useState<BilgiliBrandGalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [deletingGalleryId, setDeletingGalleryId] = useState<string | null>(null);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resubmit, setResubmit] = useState(isRejected);

  const update = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    let cancelled = false;
    const loadGallery = async () => {
      setGalleryLoading(true);
      try {
        const items = await brandService.getBrandGallery(brand.id);
        if (!cancelled) setGalleryItems(items);
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setGalleryLoading(false);
      }
    };
    loadGallery();
    return () => {
      cancelled = true;
    };
  }, [brand.id]);

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || isSuspended) return;

    setGalleryError(null);
    setGalleryUploading(true);
    try {
      const item = await brandService.uploadGalleryImage(brand.id, user.id, file);
      setGalleryItems((prev) => [...prev, item]);
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Fotoğraf yüklenemedi.');
    } finally {
      setGalleryUploading(false);
    }
  };

  const handleGalleryDelete = async (imageId: string) => {
    if (!user || isSuspended) return;
    setGalleryError(null);
    setDeletingGalleryId(imageId);
    try {
      await brandService.deleteGalleryImage(brand.id, user.id, imageId);
      setGalleryItems((prev) => prev.filter((item) => item.id !== imageId));
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Fotoğraf silinemedi.');
    } finally {
      setDeletingGalleryId(null);
    }
  };

  const handleSave = async () => {
    if (!user || isSuspended) return;

    if (!form.description.trim() || form.description.trim().length < 50) {
      setError('Açıklama en az 50 karakter olmalıdır.');
      return;
    }
    if (!isApproved && !form.name.trim()) {
      setError('Marka adı zorunludur.');
      return;
    }
    if (!isApproved && !form.trade_registry_no.trim()) {
      setError('Ticaret sicil numarası zorunludur.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const input: BrandOwnerUpdateInput = {
        ...form,
        show_founder_name: form.show_founder_name,
        logoFile,
        coverFile,
        resubmit: isRejected && resubmit,
      };
      const updated = await brandService.updateOwnBrand(brand.id, user.id, input);
      onSaved(updated);
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Kaydedilirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#E30613] focus:outline-none text-sm';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div className="relative bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-xl">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between z-10">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Markayı Düzenle</h3>
            <p className="text-sm text-gray-500">{brand.name}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {isRejected && brand.rejection_reason && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-medium">Red gerekçesi</p>
              <p className="mt-1">{brand.rejection_reason}</p>
            </div>
          )}

          {isApproved && (
            <p className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
              Onaylı markalarda marka adı ve ticaret sicil numarası değiştirilemez. Diğer vitrin bilgilerinizi güncelleyebilirsiniz.
            </p>
          )}

          <section className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-800">Marka Bilgileri</h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Marka Adı {!isApproved && '*'}</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                disabled={isApproved || isSuspended}
                className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-500`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slogan</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => update('tagline', e.target.value)}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sektör *</label>
              <select
                value={form.category}
                onChange={(e) => update('category', e.target.value)}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
              >
                {BRAND_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Marka Hikâyesi / Açıklama *</label>
              <textarea
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                rows={5}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
              />
              <p className="mt-1 text-xs text-gray-500">{form.description.length} / min. 50 karakter</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
                {brand.logo_url && !logoFile && (
                  <img src={brand.logo_url} alt="" className="w-12 h-12 rounded-lg object-cover mb-2 border border-gray-100" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isSuspended}
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="text-sm w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kapak Görseli</label>
                {brand.cover_image_url && !coverFile && (
                  <img src={brand.cover_image_url} alt="" className="w-full h-16 rounded-lg object-cover mb-2 border border-gray-100" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isSuspended}
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  className="text-sm w-full"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <h4 className="text-sm font-semibold text-gray-800">Sosyal Medya & Web</h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Web Sitesi</label>
              <input
                type="url"
                value={form.website_url}
                onChange={(e) => update('website_url', e.target.value)}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
                placeholder="https://"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Instagram</label>
                <input
                  type="text"
                  value={form.instagram}
                  onChange={(e) => update('instagram', e.target.value)}
                  disabled={isSuspended}
                  className={`${inputClass} disabled:bg-gray-50`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn</label>
                <input
                  type="text"
                  value={form.linkedin}
                  onChange={(e) => update('linkedin', e.target.value)}
                  disabled={isSuspended}
                  className={`${inputClass} disabled:bg-gray-50`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">X (Twitter)</label>
                <input
                  type="text"
                  value={form.twitter}
                  onChange={(e) => update('twitter', e.target.value)}
                  disabled={isSuspended}
                  className={`${inputClass} disabled:bg-gray-50`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">TikTok</label>
                <input
                  type="text"
                  value={form.tiktok}
                  onChange={(e) => update('tiktok', e.target.value)}
                  disabled={isSuspended}
                  className={`${inputClass} disabled:bg-gray-50`}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <h4 className="text-sm font-semibold text-gray-800">Ticari Bilgiler</h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bağlı Olduğu Ticaret Odası</label>
              <input
                type="text"
                value={form.trade_chamber}
                onChange={(e) => update('trade_chamber', e.target.value)}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ticaret Sicil Numarası {!isApproved && '*'}
              </label>
              <input
                type="text"
                value={form.trade_registry_no}
                onChange={(e) => update('trade_registry_no', e.target.value)}
                disabled={isApproved || isSuspended}
                className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-500`}
              />
              <p className="mt-1 text-xs text-gray-500">Sicil numarası yalnızca admin tarafından görülür.</p>
            </div>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <h4 className="text-sm font-semibold text-gray-800">Görünürlük</h4>
            <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-gray-200 bg-gray-50 p-4">
              <input
                type="checkbox"
                checked={form.show_founder_name}
                onChange={(e) => update('show_founder_name', e.target.checked)}
                disabled={isSuspended}
                className="mt-1 rounded border-gray-300 text-[#E30613] focus:ring-[#E30613]"
              />
              <div className="text-sm">
                <span className="font-medium text-gray-900">Adım marka kartında görünsün</span>
                <p className="mt-0.5 text-gray-600">
                  Kapalıyken adınız vitrinde gizlenir; mezuniyet yılı ve fakülte bilgisi görünmeye devam edebilir.
                </p>
              </div>
            </label>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-gray-800">Galeri</h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  Showroom tarzı marka fotoğrafları (en fazla {BRAND_GALLERY_MAX} adet)
                </p>
              </div>
              <span className="text-xs font-medium text-gray-500">
                {galleryItems.length} / {BRAND_GALLERY_MAX}
              </span>
            </div>

            {galleryLoading ? (
              <p className="text-sm text-gray-500">Galeri yükleniyor...</p>
            ) : (
              <BrandGalleryGrid
                items={galleryItems}
                editable={!isSuspended}
                onDelete={handleGalleryDelete}
                deletingId={deletingGalleryId}
                emptyMessage="Henüz galeri fotoğrafı eklenmemiş."
              />
            )}

            {!isSuspended && galleryItems.length < BRAND_GALLERY_MAX && (
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-3 text-sm font-medium text-gray-700 hover:border-[#E30613] hover:text-[#E30613]">
                  {galleryUploading ? 'Yükleniyor...' : 'Fotoğraf Ekle'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={galleryUploading}
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {galleryError && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{galleryError}</p>
            )}
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <h4 className="text-sm font-semibold text-gray-800">Mezunlara Özel Avantaj (opsiyonel)</h4>
            <input
              type="text"
              value={form.member_offer_title}
              onChange={(e) => update('member_offer_title', e.target.value)}
              disabled={isSuspended}
              className={`${inputClass} disabled:bg-gray-50`}
              placeholder="Kampanya başlığı"
            />
            <textarea
              value={form.member_offer_description}
              onChange={(e) => update('member_offer_description', e.target.value)}
              rows={2}
              disabled={isSuspended}
              className={`${inputClass} disabled:bg-gray-50`}
              placeholder="Kampanya açıklaması"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={form.member_discount_code}
                onChange={(e) => update('member_discount_code', e.target.value)}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
                placeholder="İndirim kodu"
              />
              <input
                type="date"
                value={form.member_offer_valid_until}
                onChange={(e) => update('member_offer_valid_until', e.target.value)}
                disabled={isSuspended}
                className={`${inputClass} disabled:bg-gray-50`}
              />
            </div>
          </section>

          {isRejected && (
            <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-amber-200 bg-amber-50 p-4">
              <input
                type="checkbox"
                checked={resubmit}
                onChange={(e) => setResubmit(e.target.checked)}
                className="mt-1 rounded border-gray-300 text-[#E30613] focus:ring-[#E30613]"
              />
              <div className="text-sm">
                <span className="font-medium text-gray-900">Güncellemeleri incelemeye gönder</span>
                <p className="text-gray-600 mt-0.5">
                  Kaydettiğinizde marka durumu &quot;İnceleniyor&quot; olarak güncellenir ve admin ekibi bilgilerinizi tekrar değerlendirir.
                </p>
              </div>
            </label>
          )}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            İptal
          </button>
          {!isSuspended && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Kaydediliyor...' : isRejected && resubmit ? 'Kaydet ve Gönder' : 'Kaydet'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const MyBrandsManagement: React.FC = () => {
  const { user } = useAuthStore();
  const [brands, setBrands] = useState<BilgiliBrand[]>([]);
  const [settings, setSettings] = useState<BilgiliBrandSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingBrand, setEditingBrand] = useState<BilgiliBrand | null>(null);

  const loadBrands = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [userBrands, brandSettings] = await Promise.all([
        brandService.getUserBrands(user.id),
        brandService.getSettings(),
      ]);
      setBrands(userBrands);
      setSettings(brandSettings);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBrands();
  }, [loadBrands]);

  const handleSaved = (updated: BilgiliBrand) => {
    setBrands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const canApplyPopup = (brand: BilgiliBrand) =>
    brand.status === 'approved' &&
    settings?.popup_campaign_active &&
    settings?.popup_brand_applications_open &&
    brand.popup_application_status !== 'approved' &&
    brand.popup_application_status !== 'pending';

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-500">
        Markalarınız yükleniyor...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Markalarım</h2>
          <p className="text-sm text-gray-600 mt-1">
            Bilgili Markalar vitrinindeki markalarınızı buradan yönetebilirsiniz.
          </p>
        </div>
        <Link
          to="/bilgili-markalar/basvur"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Yeni Marka Başvurusu
        </Link>
      </div>

      {brands.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-10 text-center">
          <div className="w-14 h-14 bg-red-50 text-[#E30613] rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Henüz marka başvurunuz yok</h3>
          <p className="text-gray-600 mt-2 max-w-md mx-auto text-sm">
            Mezun markanızı Bilgili Markalar vitrininde tanıtmak için başvuru yapabilirsiniz.
          </p>
          <Link
            to="/bilgili-markalar/basvur"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700"
          >
            <Plus className="w-4 h-4" />
            Marka Başvurusu Yap
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {brands.map((brand) => {
            const statusMeta = STATUS_META[brand.status];
            const StatusIcon = statusMeta.icon;
            const popupLabel = POPUP_STATUS_LABELS[brand.popup_application_status];

            return (
              <div
                key={brand.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  {brand.logo_url ? (
                    <img
                      src={brand.logo_url}
                      alt=""
                      className="w-14 h-14 rounded-xl object-cover border border-gray-100 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                      <Store className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-gray-900 truncate">{brand.name}</h3>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusMeta.className}`}>
                        <StatusIcon className="w-3 h-3" />
                        {statusMeta.label}
                      </span>
                      {popupLabel && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          {popupLabel}
                        </span>
                      )}
                    </div>
                    {brand.tagline && (
                      <p className="text-sm text-gray-500 mt-0.5 truncate">{brand.tagline}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {brandService.getCategoryLabel(brand.category)}
                      {brand.view_count > 0 && ` · ${brand.view_count} görüntülenme`}
                    </p>
                    {brand.status === 'rejected' && brand.rejection_reason && (
                      <p className="text-xs text-red-600 mt-2 line-clamp-2">{brand.rejection_reason}</p>
                    )}
                    {brand.popup_application_status === 'rejected' &&
                      (brand.popup_rejection_reason || brand.admin_notes) && (
                      <p className="text-xs text-orange-600 mt-2 line-clamp-2">
                        Pop-up red gerekçesi: {brand.popup_rejection_reason || brand.admin_notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {brand.status === 'approved' && (
                    <Link
                      to={`/bilgili-markalar?brand=${brand.slug}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <Eye className="w-4 h-4" />
                      Vitrinde Gör
                    </Link>
                  )}
                  {canApplyPopup(brand) && (
                    <Link
                      to="/bilgili-markalar/pop-up-basvur"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-purple-200 text-sm text-purple-700 bg-purple-50 hover:bg-purple-100"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Pop-up Başvur
                    </Link>
                  )}
                  {brand.status !== 'suspended' && (
                    <button
                      type="button"
                      onClick={() => setEditingBrand(brand)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-sm font-medium hover:bg-blue-100"
                    >
                      <Edit3 className="w-4 h-4" />
                      Düzenle
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingBrand && (
        <BrandEditPanel
          brand={editingBrand}
          onClose={() => setEditingBrand(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
};

export default MyBrandsManagement;
