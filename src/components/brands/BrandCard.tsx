import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Sparkles, Store, Tag } from 'lucide-react';
import type { BilgiliBrandPublic } from '../../types/bilgiliBrand';
import { brandService } from '../../services/brandService';
import BrandFounderLine from './BrandFounderLine';

const CATEGORY_GRADIENTS: Record<string, string> = {
  gida: 'from-amber-500 to-orange-400',
  moda: 'from-pink-500 to-rose-400',
  teknoloji: 'from-slate-700 to-gray-600',
  guzellik: 'from-fuchsia-500 to-purple-400',
  hizmet: 'from-blue-600 to-indigo-500',
  'el-sanatlari': 'from-emerald-600 to-teal-500',
  saglik: 'from-green-600 to-lime-500',
  egitim: 'from-violet-600 to-purple-500',
  diger: 'from-[#E30613] to-red-400',
};

interface BrandCardProps {
  brand: BilgiliBrandPublic;
  compact?: boolean;
  onSelect?: (brand: BilgiliBrandPublic) => void;
}

const BrandCard: React.FC<BrandCardProps> = ({ brand, compact = false, onSelect }) => {
  const gradient = CATEGORY_GRADIENTS[brand.category] || CATEGORY_GRADIENTS.diger;
  const hasMemberOffer = !!(brand as BilgiliBrandPublic & { member_offer_title?: string }).member_offer_title;

  const cardClassName = `group block w-full text-left bg-white rounded-[1.15rem] border border-gray-100 overflow-hidden shadow-sm hover:shadow-lg hover:border-red-100 transition-all duration-300 ${
    compact ? '' : 'h-full'
  }`;

  const stopCardNav = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const cardContent = (
    <>
      <div className={`relative ${brand.cover_image_url ? 'bg-gray-100' : `bg-gradient-to-br ${gradient}`} h-[165px]`}>
        {brand.cover_image_url ? (
          <img
            src={brand.cover_image_url}
            alt=""
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
        )}
        {brand.cover_image_url && (
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
        )}

        {brand.is_featured && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-[#E30613] text-xs font-semibold backdrop-blur-sm">
            <Sparkles className="w-3 h-3" />
            Öne Çıkan
          </span>
        )}

        {brand.popup_application_status === 'approved' && brand.popup_market_participant && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E30613] text-white text-xs font-medium">
            <Store className="w-3 h-3" />
            Pop-up
          </span>
        )}

        <div className="absolute -bottom-9 left-[1.15rem]">
          <div className="w-[4.6rem] h-[4.6rem] rounded-xl border-4 border-white bg-white shadow-md overflow-hidden flex items-center justify-center">
            {brand.logo_url ? (
              <img src={brand.logo_url} alt={brand.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-[1.35rem] font-bold text-[#E30613]">{brand.name.charAt(0)}</span>
            )}
          </div>
        </div>
      </div>

      <div className={`p-[1.15rem] pt-11 ${compact ? 'pb-3' : ''}`}>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E30613]">
          {brandService.getCategoryLabel(brand.category)}
        </p>
        <h3 className="mt-1 text-[1.15rem] font-bold text-gray-900 group-hover:text-[#E30613] transition-colors line-clamp-1">
          {brand.name}
        </h3>
        {brand.tagline && (
          <p className="mt-1.5 text-[0.9rem] text-gray-500 line-clamp-2">{brand.tagline}</p>
        )}

        <div className="mt-3 space-y-1.5">
          <BrandFounderLine
            founderName={brand.founder_name}
            founderMemberId={brand.founder_member_id}
            showFounderName={brand.show_founder_name}
            graduationYear={brand.graduation_year}
            faculty={brand.faculty}
            onLinkClick={onSelect ? stopCardNav : undefined}
          />
          {hasMemberOffer && (
            <span className="inline-flex items-center gap-1 text-[0.8rem] text-emerald-600 font-medium">
              <Tag className="w-3 h-3" />
              Üyelere özel
            </span>
          )}
        </div>

        {!compact && (
          <span className="mt-3 inline-flex items-center gap-1 text-xs text-gray-400 group-hover:text-[#E30613]">
            <ExternalLink className="w-3 h-3" />
            Detayları gör
          </span>
        )}
      </div>
    </>
  );

  if (onSelect) {
    return (
      <button type="button" onClick={() => onSelect(brand)} className={cardClassName}>
        {cardContent}
      </button>
    );
  }

  return (
    <Link to={`/bilgili-markalar/${brand.slug}`} className={cardClassName}>
      {cardContent}
    </Link>
  );
};

export default BrandCard;
