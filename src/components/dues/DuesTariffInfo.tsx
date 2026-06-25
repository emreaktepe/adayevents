import React from 'react';
import { DuesService } from '../../services/duesService';

export type DuesTariffInfoVariant = 'card' | 'banner' | 'onDark';

export interface DuesTariffInfoProps {
  variant?: DuesTariffInfoVariant;
  className?: string;
  /** `banner` için: turuncu uyarı bandı veya gri/nötr kart içi */
  bannerTone?: 'warning' | 'neutral';
}

/** İlk üyelik ve yıllık aidat tutarları + ortak bilgilendirme notu — tüm kullanıcı arayüzünde tek tip gösterim. */
const DuesTariffInfo: React.FC<DuesTariffInfoProps> = ({
  variant = 'card',
  className = '',
  bannerTone = 'warning',
}) => {
  const initial = DuesService.getInitialMembershipFee().toLocaleString('tr-TR');
  const annual = DuesService.getAnnualMembershipDues().toLocaleString('tr-TR');
  const footnote = DuesService.getAidatTarifesiFootnote();

  if (variant === 'banner') {
    const tone =
      bannerTone === 'neutral'
        ? 'border-gray-200 bg-white text-gray-900'
        : 'border-orange-200/80 bg-white/90 text-orange-900';
    const footnoteTone = bannerTone === 'neutral' ? 'text-gray-600' : 'text-orange-800/90';

    return (
      <div className={`rounded-lg border p-3 text-xs sm:text-sm ${tone} ${className}`}>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <span className="font-semibold">İlk Üyelik Aidatı :</span> {initial} TL
          </span>
          <span>
            <span className="font-semibold">Yıllık Aidat :</span> {annual} TL
          </span>
        </div>
        <p className={`mt-2 text-[11px] sm:text-xs italic ${footnoteTone}`}>*{footnote}</p>
      </div>
    );
  }

  if (variant === 'onDark') {
    return (
      <div
        className={`rounded-lg border border-white/25 bg-white/10 p-3 text-xs sm:text-sm text-white ${className}`}
      >
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <span className="font-semibold">İlk Üyelik Aidatı :</span> {initial} TL
          </span>
          <span>
            <span className="font-semibold">Yıllık Aidat :</span> {annual} TL
          </span>
        </div>
        <p className="mt-2 text-[11px] sm:text-xs text-red-50/95 italic">*{footnote}</p>
      </div>
    );
  }

  return (
    <div className={`p-4 bg-indigo-50 border border-indigo-200 rounded-lg ${className}`}>
      <h4 className="font-semibold text-indigo-800 mb-3">Aidat Bilgileri</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div className="bg-white border border-indigo-100 rounded-lg p-3">
          <p className="text-xs text-indigo-600 font-medium mb-1">İlk Üyelik Aidatı</p>
          <p className="text-lg font-bold text-indigo-900">{initial} TL</p>
        </div>
        <div className="bg-white border border-indigo-100 rounded-lg p-3">
          <p className="text-xs text-indigo-600 font-medium mb-1">Yıllık Aidat</p>
          <p className="text-lg font-bold text-indigo-900">{annual} TL</p>
        </div>
      </div>
      <p className="text-xs text-indigo-700 italic">*{footnote}</p>
    </div>
  );
};

export default DuesTariffInfo;
