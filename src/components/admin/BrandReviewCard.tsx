import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import type { BrandPendingReview } from '../../types/brand';
import { BRAND_CATEGORIES } from '../../types/brand';
import { brandService } from '../../services/brandService';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const PAYMENT_LABELS: Record<string, string> = {
  pending: 'Ödeme bekleniyor',
  submitted: 'Dekont yüklendi',
  verified: 'Ödeme onaylandı',
  rejected: 'Ödeme reddedildi',
  not_required: 'Ödeme gerekli değil',
};

interface BrandReviewCardProps {
  brand: BrandPendingReview;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

function categoryLabel(value: string): string {
  return BRAND_CATEGORIES.find((c) => c.value === value)?.label || value;
}

function SocialLink({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  const url = href.startsWith('http') ? href : `https://${href}`;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm text-aday-blue hover:underline"
    >
      {icon}
      {label}
      <ExternalLink className="w-3 h-3 opacity-60" />
    </a>
  );
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value?.trim()) return null;
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</dt>
      <dd className="text-sm text-aday-ink mt-0.5 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}

const BrandReviewCard: React.FC<BrandReviewCardProps> = ({ brand, onApprove, onReject }) => {
  const [expanded, setExpanded] = useState(true);
  const [loadingReceipt, setLoadingReceipt] = useState(false);

  const openReceipt = async () => {
    if (!brand.receipt_file_path) return;
    setLoadingReceipt(true);
    try {
      const url = await brandService.getReceiptSignedUrl(brand.receipt_file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Dekont açılamadı.');
    } finally {
      setLoadingReceipt(false);
    }
  };

  return (
    <article className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-4 flex items-start gap-4 border-b border-gray-100">
        {brand.logo_url ? (
          <img src={brand.logo_url} alt={brand.name} className="w-16 h-16 rounded-lg object-cover border border-gray-100 flex-shrink-0" />
        ) : (
          <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 text-xs flex-shrink-0">Logo yok</div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-lg text-aday-ink">{brand.name}</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Onay bekliyor</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{categoryLabel(brand.category)}</span>
          </div>
          {brand.tagline && <p className="text-sm text-gray-600 mt-1">{brand.tagline}</p>}
          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {new Date(brand.created_at).toLocaleString('tr-TR')} · slug: {brand.slug}
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button size="sm" onClick={() => onApprove(brand.id)}>Onayla</Button>
          <Button size="sm" variant="outline" onClick={() => onReject(brand.id)}>Reddet</Button>
        </div>
      </div>

      {/* Cover preview */}
      {brand.cover_image_url && (
        <div className="h-40 bg-gray-100 border-b border-gray-100">
          <img src={brand.cover_image_url} alt={`${brand.name} kapak`} className="w-full h-full object-cover" />
        </div>
      )}

      {/* Toggle */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-center gap-1 py-2 text-xs text-gray-500 hover:bg-gray-50 border-b border-gray-100"
      >
        {expanded ? <><ChevronUp className="w-4 h-4" /> Detayları gizle</> : <><ChevronDown className="w-4 h-4" /> Detayları incele</>}
      </button>

      {expanded && (
        <div className="p-4 grid md:grid-cols-2 gap-6">
          {/* Başvuran */}
          <section>
            <h3 className="text-sm font-bold text-aday-ink mb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-aday-blue" /> Başvuran
            </h3>
            <dl className="space-y-2">
              <DetailRow label="Ad Soyad" value={brand.applicant?.full_name} />
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">E-posta</dt>
                <dd className="text-sm mt-0.5 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  <a href={`mailto:${brand.applicant?.email}`} className="text-aday-blue hover:underline">{brand.applicant?.email}</a>
                </dd>
              </div>
              {brand.applicant?.phone && (
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Telefon</dt>
                  <dd className="text-sm mt-0.5 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    {brand.applicant.phone}
                  </dd>
                </div>
              )}
              <DetailRow label="Kurucu / Temsilci" value={brand.founder_name} />
            </dl>
          </section>

          {/* Marka bilgileri */}
          <section>
            <h3 className="text-sm font-bold text-aday-ink mb-3">Marka Bilgileri</h3>
            <dl className="space-y-3">
              <DetailRow label="Açıklama" value={brand.description} />
              {brand.tags && brand.tags.length > 0 && (
                <DetailRow label="Etiketler" value={brand.tags.join(', ')} />
              )}
            </dl>
          </section>

          {/* Sosyal & web */}
          <section>
            <h3 className="text-sm font-bold text-aday-ink mb-3">Sosyal & Web</h3>
            <div className="flex flex-col gap-2">
              {brand.website_url && <SocialLink href={brand.website_url} label="Website" icon={<Globe className="w-3.5 h-3.5" />} />}
              {brand.instagram && <SocialLink href={brand.instagram.includes('instagram') ? brand.instagram : `https://instagram.com/${brand.instagram.replace('@', '')}`} label="Instagram" icon={<Instagram className="w-3.5 h-3.5" />} />}
              {brand.linkedin && <SocialLink href={brand.linkedin} label="LinkedIn" icon={<Linkedin className="w-3.5 h-3.5" />} />}
              {brand.tiktok && <SocialLink href={brand.tiktok.includes('tiktok') ? brand.tiktok : `https://tiktok.com/@${brand.tiktok.replace('@', '')}`} label="TikTok" icon={<Globe className="w-3.5 h-3.5" />} />}
              {brand.twitter && <SocialLink href={brand.twitter} label="Twitter / X" icon={<Globe className="w-3.5 h-3.5" />} />}
              {!brand.website_url && !brand.instagram && !brand.linkedin && !brand.tiktok && !brand.twitter && (
                <p className="text-sm text-gray-400">Sosyal medya bilgisi girilmemiş.</p>
              )}
            </div>
          </section>

          {/* Ticari & ödeme */}
          <section>
            <h3 className="text-sm font-bold text-aday-ink mb-3">Ticari & Ödeme</h3>
            <dl className="space-y-2">
              <DetailRow label="Ticaret Odası" value={brand.trade_chamber} />
              <DetailRow label="Ticaret Sicil No" value={brand.trade_registry_no} />
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Ödeme Durumu</dt>
                <dd className="text-sm mt-0.5">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                    brand.payment_status === 'not_required' ? 'bg-gray-100 text-gray-600' :
                    brand.payment_status === 'submitted' ? 'bg-blue-100 text-blue-700' :
                    brand.payment_status === 'verified' ? 'bg-green-100 text-green-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {PAYMENT_LABELS[brand.payment_status] || brand.payment_status}
                  </span>
                  {brand.listing_fee != null && brand.payment_status !== 'not_required' && (
                    <span className="ml-2 text-sm text-gray-600">{brand.listing_fee} TL</span>
                  )}
                </dd>
              </div>
              {brand.receipt_file_path && (
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Dekont</dt>
                  <dd className="mt-1">
                    <Button size="sm" variant="outline" onClick={openReceipt} isLoading={loadingReceipt} leftIcon={<FileText className="w-4 h-4" />}>
                      Dekontu Görüntüle
                    </Button>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </div>
      )}
    </article>
  );
};

export default BrandReviewCard;
