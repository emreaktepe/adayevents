import React, { useEffect, useState } from 'react';
import { ImagePlus, Store } from 'lucide-react';
import Modal, { inputClassName, labelClassName } from '../ui/Modal';
import Button from '../ui/Button';
import BrandGalleryGrid from './BrandGalleryGrid';
import { brandService } from '../../services/brandService';
import type { Brand, BrandGalleryItem, BrandOwnerUpdateInput } from '../../types/brand';
import { BRAND_CATEGORIES, BRAND_GALLERY_MAX } from '../../types/brand';

const MIN_DESCRIPTION_LENGTH = 50;

function brandToForm(brand: Brand) {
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
    founder_name: brand.founder_name || '',
    show_founder_name: brand.show_founder_name !== false,
  };
}

interface ImagePickerProps {
  label: string;
  currentUrl?: string | null;
  previewUrl?: string | null;
  onChange: (file: File | null) => void;
  aspect?: 'square' | 'wide';
  disabled?: boolean;
}

const ImagePicker: React.FC<ImagePickerProps> = ({
  label,
  currentUrl,
  previewUrl,
  onChange,
  aspect = 'square',
  disabled,
}) => {
  const displayUrl = previewUrl || currentUrl;
  return (
    <div>
      <label className={labelClassName}>{label}</label>
      <label
        className={`relative block overflow-hidden rounded-xl border-2 border-dashed border-aday-ink/15 bg-aday-cream/50 cursor-pointer hover:border-aday-blue/40 transition-colors ${
          aspect === 'wide' ? 'h-28' : 'h-32 w-32'
        } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
      >
        {displayUrl ? (
          <img src={displayUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 gap-1">
            <ImagePlus className="w-6 h-6" />
            <span className="text-xs">Yükle</span>
          </div>
        )}
        <div className="absolute inset-0 bg-aday-ink/0 hover:bg-aday-ink/10 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
          <span className="text-xs font-medium text-white bg-aday-ink/60 px-2 py-1 rounded-lg">Değiştir</span>
        </div>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={disabled}
          onChange={(e) => onChange(e.target.files?.[0] || null)}
        />
      </label>
    </div>
  );
};

interface BrandEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  brand: Brand | null;
  userId: string;
  onSaved: (brand: Brand) => void;
}

const BrandEditModal: React.FC<BrandEditModalProps> = ({
  isOpen,
  onClose,
  brand,
  userId,
  onSaved,
}) => {
  const isApproved = brand?.status === 'approved';
  const isRejected = brand?.status === 'rejected';
  const isSuspended = brand?.status === 'suspended';

  const [form, setForm] = useState(() => (brand ? brandToForm(brand) : brandToForm({} as Brand)));
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [galleryItems, setGalleryItems] = useState<BrandGalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [deletingGalleryId, setDeletingGalleryId] = useState<string | null>(null);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resubmit, setResubmit] = useState(false);

  const update = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    if (!isOpen || !brand) return;
    setForm(brandToForm(brand));
    setLogoFile(null);
    setCoverFile(null);
    setLogoPreview(null);
    setCoverPreview(null);
    setError(null);
    setGalleryError(null);
    setResubmit(brand.status === 'rejected');
  }, [isOpen, brand?.id, brand?.status]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  useEffect(() => {
    if (!isOpen || !brand) return;
    let cancelled = false;
    setGalleryLoading(true);
    brandService
      .getGallery(brand.id)
      .then((items) => {
        if (!cancelled) setGalleryItems(items);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setGalleryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, brand?.id]);

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !brand || isSuspended) return;
    setGalleryError(null);
    setGalleryUploading(true);
    try {
      const item = await brandService.uploadGalleryImage(brand.id, userId, file);
      setGalleryItems((prev) => [...prev, item]);
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Fotoğraf yüklenemedi.');
    } finally {
      setGalleryUploading(false);
    }
  };

  const handleGalleryDelete = async (imageId: string) => {
    if (!brand || isSuspended) return;
    setGalleryError(null);
    setDeletingGalleryId(imageId);
    try {
      await brandService.deleteGalleryImage(brand.id, userId, imageId);
      setGalleryItems((prev) => prev.filter((item) => item.id !== imageId));
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Fotoğraf silinemedi.');
    } finally {
      setDeletingGalleryId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand || isSuspended) return;

    if (!form.description.trim() || form.description.trim().length < MIN_DESCRIPTION_LENGTH) {
      setError(`Açıklama en az ${MIN_DESCRIPTION_LENGTH} karakter olmalıdır.`);
      return;
    }
    if (!isApproved && !form.name.trim()) {
      setError('Marka adı zorunludur.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const input: BrandOwnerUpdateInput = {
        ...form,
        logoFile,
        coverFile,
        resubmit: isRejected && resubmit,
      };
      const updated = await brandService.updateBrand(brand.id, userId, input);
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  if (!brand) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Markayı Düzenle"
      description={brand.name}
      size="lg"
      icon={<Store className="w-5 h-5" />}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            İptal
          </Button>
          <Button type="submit" form="brand-edit-form" isLoading={saving}>
            Kaydet
          </Button>
        </>
      }
    >
      <form id="brand-edit-form" onSubmit={handleSave} className="space-y-8">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        {isRejected && brand.rejection_reason && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-medium">Red gerekçesi</p>
            <p className="mt-1">{brand.rejection_reason}</p>
            <label className="mt-3 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={resubmit}
                onChange={(e) => setResubmit(e.target.checked)}
                className="rounded border-gray-300 text-aday-blue focus:ring-aday-blue"
              />
              <span>Düzenlemeleri kaydedip yeniden onaya gönder</span>
            </label>
          </div>
        )}

        {isApproved && (
          <p className="text-sm text-aday-blue bg-aday-blue/5 border border-aday-blue/15 rounded-xl px-3 py-2">
            Onaylı markalarda marka adı değiştirilemez. Logo, kapak ve vitrin bilgilerinizi güncelleyebilirsiniz.
          </p>
        )}

        {/* Görseller */}
        <section className="space-y-4">
          <h3 className="font-display font-bold text-aday-ink">Görseller</h3>
          {!brand.logo_url && !brand.cover_image_url && !logoFile && !coverFile && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
              Vitrinde görsel göstermek için logo ve kapak görseli yükleyin.
            </p>
          )}
          <div className="flex flex-wrap gap-6 items-start">
            <ImagePicker
              label="Logo"
              currentUrl={brand.logo_url}
              previewUrl={logoPreview}
              onChange={setLogoFile}
              disabled={isSuspended}
            />
            <div className="flex-1 min-w-[200px]">
              <ImagePicker
                label="Kapak Görseli"
                currentUrl={brand.cover_image_url}
                previewUrl={coverPreview}
                onChange={setCoverFile}
                aspect="wide"
                disabled={isSuspended}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className={labelClassName}>Galeri Fotoğrafları</label>
              {galleryItems.length < BRAND_GALLERY_MAX && !isSuspended && (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-aday-blue bg-aday-blue/10 hover:bg-aday-blue/15 cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  {galleryUploading ? 'Yükleniyor...' : 'Fotoğraf Ekle'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={galleryUploading}
                    onChange={handleGalleryUpload}
                  />
                </label>
              )}
            </div>
            {galleryError && (
              <p className="text-sm text-red-600 mb-2">{galleryError}</p>
            )}
            {galleryLoading ? (
              <p className="text-sm text-gray-500 py-8 text-center">Galeri yükleniyor...</p>
            ) : (
              <BrandGalleryGrid
                items={galleryItems}
                editable={!isSuspended}
                onDelete={handleGalleryDelete}
                deletingId={deletingGalleryId}
                emptyMessage="Henüz galeri fotoğrafı yok. Marka detay sayfasında görünecek fotoğrafları buradan ekleyin."
              />
            )}
          </div>
        </section>

        {/* Marka Bilgileri */}
        <section className="space-y-4 border-t border-aday-ink/8 pt-6">
          <h3 className="font-display font-bold text-aday-ink">Marka Bilgileri</h3>
          <div>
            <label className={labelClassName}>Marka Adı {!isApproved && '*'}</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              disabled={isApproved || isSuspended}
              className={`${inputClassName} disabled:bg-gray-50 disabled:text-gray-500`}
            />
          </div>
          <div>
            <label className={labelClassName}>Slogan</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => update('tagline', e.target.value)}
              disabled={isSuspended}
              className={`${inputClassName} disabled:bg-gray-50`}
              placeholder="Kısa tanıtım cümlesi"
            />
          </div>
          <div>
            <label className={labelClassName}>Sektör *</label>
            <select
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
              disabled={isSuspended}
              className={`${inputClassName} disabled:bg-gray-50`}
            >
              {BRAND_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClassName}>Marka Açıklaması *</label>
            <textarea
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              rows={5}
              disabled={isSuspended}
              className={`${inputClassName} disabled:bg-gray-50`}
            />
            <p className={`mt-1 text-xs ${form.description.trim().length >= MIN_DESCRIPTION_LENGTH ? 'text-green-600' : 'text-gray-500'}`}>
              {form.description.trim().length} / min. {MIN_DESCRIPTION_LENGTH} karakter
            </p>
          </div>
          <div>
            <label className={labelClassName}>Kurucu Adı</label>
            <input
              type="text"
              value={form.founder_name}
              onChange={(e) => update('founder_name', e.target.value)}
              disabled={isSuspended}
              className={`${inputClassName} disabled:bg-gray-50`}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-aday-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.show_founder_name}
              onChange={(e) => update('show_founder_name', e.target.checked)}
              disabled={isSuspended}
              className="rounded border-gray-300 text-aday-blue focus:ring-aday-blue"
            />
            Kurucu adını vitrinde göster
          </label>
        </section>

        {/* Sosyal & Ticari */}
        <section className="space-y-4 border-t border-aday-ink/8 pt-6">
          <h3 className="font-display font-bold text-aday-ink">Sosyal Medya & Web</h3>
          <div>
            <label className={labelClassName}>Web Sitesi</label>
            <input
              type="url"
              value={form.website_url}
              onChange={(e) => update('website_url', e.target.value)}
              disabled={isSuspended}
              placeholder="https://"
              className={`${inputClassName} disabled:bg-gray-50`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClassName}>Instagram</label>
              <input
                type="text"
                value={form.instagram}
                onChange={(e) => update('instagram', e.target.value)}
                disabled={isSuspended}
                placeholder="@kullanici"
                className={`${inputClassName} disabled:bg-gray-50`}
              />
            </div>
            <div>
              <label className={labelClassName}>LinkedIn</label>
              <input
                type="text"
                value={form.linkedin}
                onChange={(e) => update('linkedin', e.target.value)}
                disabled={isSuspended}
                className={`${inputClassName} disabled:bg-gray-50`}
              />
            </div>
            <div>
              <label className={labelClassName}>Twitter / X</label>
              <input
                type="text"
                value={form.twitter}
                onChange={(e) => update('twitter', e.target.value)}
                disabled={isSuspended}
                className={`${inputClassName} disabled:bg-gray-50`}
              />
            </div>
            <div>
              <label className={labelClassName}>TikTok</label>
              <input
                type="text"
                value={form.tiktok}
                onChange={(e) => update('tiktok', e.target.value)}
                disabled={isSuspended}
                className={`${inputClassName} disabled:bg-gray-50`}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClassName}>Ticaret Odası</label>
              <input
                type="text"
                value={form.trade_chamber}
                onChange={(e) => update('trade_chamber', e.target.value)}
                disabled={isSuspended}
                className={`${inputClassName} disabled:bg-gray-50`}
              />
            </div>
            <div>
              <label className={labelClassName}>Ticaret Sicil No</label>
              <input
                type="text"
                value={form.trade_registry_no}
                onChange={(e) => update('trade_registry_no', e.target.value)}
                disabled={isApproved || isSuspended}
                className={`${inputClassName} disabled:bg-gray-50`}
              />
            </div>
          </div>
        </section>
      </form>
    </Modal>
  );
};

export default BrandEditModal;
