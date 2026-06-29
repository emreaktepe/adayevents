import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Globe,
  ImagePlus,
  Megaphone,
  Package,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import Modal, { inputClassName, labelClassName } from '../ui/Modal';
import Button from '../ui/Button';
import type { BrandCampaign, BrandProduct, BrandSalesChannel } from '../../types/brand';
import type { AdayEvent } from '../../types/event';

export interface ProductFormData {
  title: string;
  price_display: string;
  description: string;
  sales_url: string;
  imageFile: File | null;
  removeImage: boolean;
}

export interface CampaignFormData {
  title: string;
  discount_code: string;
  description: string;
  valid_until: string;
}

export interface ChannelFormData {
  label: string;
  url: string;
}

const emptyProduct = (): ProductFormData => ({
  title: '',
  price_display: '',
  description: '',
  sales_url: '',
  imageFile: null,
  removeImage: false,
});

const emptyCampaign = (): CampaignFormData => ({
  title: '',
  discount_code: '',
  description: '',
  valid_until: '',
});

const emptyChannel = (): ChannelFormData => ({
  label: '',
  url: '',
});

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ProductFormData) => Promise<void>;
  initial?: BrandProduct | null;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initial,
}) => {
  const [form, setForm] = useState<ProductFormData>(emptyProduct);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      initial
        ? {
            title: initial.title,
            price_display: initial.price_display || '',
            description: initial.description || '',
            sales_url: initial.sales_url || '',
            imageFile: null,
            removeImage: false,
          }
        : emptyProduct()
    );
    setImagePreview(initial?.image_url ?? null);
    setError(null);
  }, [isOpen, initial]);

  useEffect(() => {
    if (!form.imageFile) return;
    const url = URL.createObjectURL(form.imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [form.imageFile]);

  const update = (key: keyof ProductFormData, value: string | File | null | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleImageChange = (file: File | null) => {
    setForm((prev) => ({ ...prev, imageFile: file, removeImage: false }));
    if (!file && initial?.image_url) {
      setImagePreview(initial.image_url);
    } else if (!file) {
      setImagePreview(null);
    }
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({ ...prev, imageFile: null, removeImage: true }));
    setImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Ürün adı zorunludur.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } catch {
      setError('Ürün kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
      description="Marka vitrininizde görünecek ürün bilgilerini girin."
      icon={<Package className="w-5 h-5" />}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            İptal
          </Button>
          <Button type="submit" form="product-form" isLoading={saving}>
            {initial ? 'Kaydet' : 'Ürün Ekle'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
        <div>
          <label className={labelClassName}>Ürün Görseli</label>
          <div className="flex items-start gap-4">
            <label
              className={`relative block h-28 w-28 overflow-hidden rounded-xl border-2 border-dashed border-aday-ink/15 bg-aday-cream/50 cursor-pointer hover:border-aday-blue/40 transition-colors ${saving ? 'opacity-50 pointer-events-none' : ''}`}
            >
              {imagePreview ? (
                <img src={imagePreview} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 gap-1">
                  <ImagePlus className="w-6 h-6" />
                  <span className="text-xs">Yükle</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={saving}
                onChange={(e) => handleImageChange(e.target.files?.[0] || null)}
              />
            </label>
            <div className="text-xs text-gray-500 space-y-2 pt-1">
              <p>Vitrin ve marka sayfasında görünür. JPG, PNG veya WebP önerilir.</p>
              {imagePreview && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="inline-flex items-center gap-1 text-red-600 hover:underline"
                >
                  <X className="w-3 h-3" />
                  Görseli kaldır
                </button>
              )}
            </div>
          </div>
        </div>
        <div>
          <label className={labelClassName}>Ürün Adı *</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Örn: El yapımı seramik kupa"
            className={inputClassName}
            autoFocus
          />
        </div>
        <div>
          <label className={labelClassName}>Fiyat</label>
          <input
            type="text"
            value={form.price_display}
            onChange={(e) => update('price_display', e.target.value)}
            placeholder="Örn: 450 TL"
            className={inputClassName}
          />
        </div>
        <div>
          <label className={labelClassName}>Açıklama</label>
          <textarea
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Ürün hakkında kısa bir açıklama..."
            rows={3}
            className={inputClassName}
          />
        </div>
        <div>
          <label className={labelClassName}>Satış Linki</label>
          <input
            type="url"
            value={form.sales_url}
            onChange={(e) => update('sales_url', e.target.value)}
            placeholder="https://..."
            className={inputClassName}
          />
        </div>
      </form>
    </Modal>
  );
};

interface CampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CampaignFormData) => Promise<void>;
  initial?: BrandCampaign | null;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initial,
}) => {
  const [form, setForm] = useState<CampaignFormData>(emptyCampaign);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      initial
        ? {
            title: initial.title,
            discount_code: initial.discount_code || '',
            description: initial.description || '',
            valid_until: initial.valid_until?.slice(0, 10) || '',
          }
        : emptyCampaign()
    );
    setError(null);
  }, [isOpen, initial]);

  const update = (key: keyof CampaignFormData, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Kampanya başlığı zorunludur.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } catch {
      setError('Kampanya kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? 'Kampanyayı Düzenle' : 'Yeni Kampanya Ekle'}
      description="Üyelere özel indirim veya kampanya oluşturun."
      icon={<Megaphone className="w-5 h-5" />}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            İptal
          </Button>
          <Button type="submit" form="campaign-form" isLoading={saving}>
            {initial ? 'Kaydet' : 'Kampanya Ekle'}
          </Button>
        </>
      }
    >
      <form id="campaign-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
        <div>
          <label className={labelClassName}>Kampanya Başlığı *</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Örn: Yaz indirimi — %20"
            className={inputClassName}
            autoFocus
          />
        </div>
        <div>
          <label className={labelClassName}>İndirim Kodu</label>
          <input
            type="text"
            value={form.discount_code}
            onChange={(e) => update('discount_code', e.target.value.toUpperCase())}
            placeholder="Örn: ADAY20"
            className={`${inputClassName} font-mono tracking-wide`}
          />
        </div>
        <div>
          <label className={labelClassName}>Açıklama</label>
          <textarea
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Kampanya detayları..."
            rows={3}
            className={inputClassName}
          />
        </div>
        <div>
          <label className={labelClassName}>Geçerlilik Tarihi</label>
          <input
            type="date"
            value={form.valid_until}
            onChange={(e) => update('valid_until', e.target.value)}
            className={inputClassName}
          />
        </div>
      </form>
    </Modal>
  );
};

interface ChannelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ChannelFormData) => Promise<void>;
  initial?: BrandSalesChannel | null;
}

export const ChannelModal: React.FC<ChannelModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initial,
}) => {
  const [form, setForm] = useState<ChannelFormData>(emptyChannel);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      initial
        ? { label: initial.label, url: initial.url }
        : emptyChannel()
    );
    setError(null);
  }, [isOpen, initial]);

  const update = (key: keyof ChannelFormData, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim()) {
      setError('Kanal adı zorunludur.');
      return;
    }
    if (!form.url.trim()) {
      setError('URL zorunludur.');
      return;
    }
    try {
      new URL(form.url.trim());
    } catch {
      setError('Geçerli bir URL girin (https://...).');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } catch {
      setError('Satış kanalı kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? 'Kanalı Düzenle' : 'Satış Kanalı Ekle'}
      description="Online mağaza veya satış platformu bağlantınızı ekleyin."
      icon={<ShoppingBag className="w-5 h-5" />}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            İptal
          </Button>
          <Button type="submit" form="channel-form" isLoading={saving}>
            {initial ? 'Kaydet' : 'Kanal Ekle'}
          </Button>
        </>
      }
    >
      <form id="channel-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
        <div>
          <label className={labelClassName}>Kanal Adı *</label>
          <input
            type="text"
            value={form.label}
            onChange={(e) => update('label', e.target.value)}
            placeholder="Örn: Shopify, Etsy, Trendyol"
            className={inputClassName}
            autoFocus
          />
        </div>
        <div>
          <label className={labelClassName}>Mağaza URL *</label>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="url"
              value={form.url}
              onChange={(e) => update('url', e.target.value)}
              placeholder="https://magaza.com"
              className={`${inputClassName} pl-10`}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
};

interface EventApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: AdayEvent | null;
  brandName: string;
  onSubmit: (boothNotes: string) => Promise<void>;
}

export const EventApplyModal: React.FC<EventApplyModalProps> = ({
  isOpen,
  onClose,
  event,
  brandName,
  onSubmit,
}) => {
  const [boothNotes, setBoothNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) setBoothNotes('');
  }, [isOpen, event?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setSaving(true);
    try {
      await onSubmit(boothNotes);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (!event) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Etkinlik Başvurusu"
      description={`${brandName} markası adına başvuru yapılacak.`}
      icon={<Calendar className="w-5 h-5" />}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            İptal
          </Button>
          <Button type="submit" form="event-apply-form" isLoading={saving}>
            Başvuruyu Gönder
          </Button>
        </>
      }
    >
      <form id="event-apply-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-aday-cream rounded-xl p-4 border border-aday-ink/8">
          <p className="font-display font-bold text-aday-ink">{event.title}</p>
          <p className="text-sm text-gray-500 mt-1">
            {new Date(event.start_date).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
          {event.description && (
            <p className="text-sm text-aday-ink/70 mt-2 line-clamp-3">{event.description}</p>
          )}
        </div>
        <div>
          <label className={labelClassName}>Stand / Booth Notları (opsiyonel)</label>
          <textarea
            value={boothNotes}
            onChange={(e) => setBoothNotes(e.target.value)}
            placeholder="Stand ihtiyaçlarınız, ürün türü veya özel talepleriniz..."
            rows={4}
            className={inputClassName}
          />
        </div>
      </form>
    </Modal>
  );
};

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  onConfirm: () => Promise<void>;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  onConfirm,
}) => {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      icon={<Trash2 className="w-5 h-5" />}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={deleting}>
            Vazgeç
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            isLoading={deleting}
            className="bg-red-600 hover:bg-red-700 focus-visible:ring-red-500"
          >
            Sil
          </Button>
        </>
      }
    >
      <p className="text-sm text-gray-600">{message}</p>
    </Modal>
  );
};
