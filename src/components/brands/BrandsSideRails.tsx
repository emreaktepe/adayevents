import React from 'react';
import AdayBadge from '../aday/AdayBadge';

interface BrandsSideRailsProps {
  side: 'left' | 'right';
  /** Geriye dönük uyumluluk için tutuluyor; artık kullanılmıyor */
  label?: string;
}

/** Dikey A DAY imza renk şeridi */
const VerticalBrandStrip: React.FC = () => (
  <div className="w-1.5 h-28 2xl:h-36 rounded-full overflow-hidden flex flex-col shadow-sm">
    <span className="flex-1 bg-aday-blue" />
    <span className="flex-1 bg-aday-red" />
    <span className="flex-1 bg-aday-yellow" />
    <span className="flex-1 bg-aday-pink" />
  </div>
);

/** Marka renkli noktalar */
const BrandDots: React.FC = () => (
  <div className="flex flex-col items-center gap-2">
    <span className="w-1.5 h-1.5 rounded-full bg-aday-blue" />
    <span className="w-1.5 h-1.5 rounded-full bg-aday-red" />
    <span className="w-1.5 h-1.5 rounded-full bg-aday-yellow" />
    <span className="w-1.5 h-1.5 rounded-full bg-aday-pink" />
  </div>
);

const BrandRail: React.FC<{ rotate: string }> = ({ rotate }) => (
  <div className="sticky top-28 flex flex-col items-center gap-6">
    <VerticalBrandStrip />
    <AdayBadge size={34} className={rotate} />
    <BrandDots />
    <div className="w-px h-16 bg-gradient-to-b from-aday-ink/15 to-transparent" />
  </div>
);

/** Sol kenar: dikey marka dokunuşu */
export const BrandsLeftRail: React.FC = () => (
  <aside className="hidden xl:flex w-14 2xl:w-16 shrink-0 flex-col items-center self-stretch border-r border-aday-ink/5 pt-10 lg:pt-12">
    <BrandRail rotate="-rotate-6" />
  </aside>
);

const BrandsSideRails: React.FC<BrandsSideRailsProps> = ({ side }) => {
  if (side === 'left') return <BrandsLeftRail />;

  return (
    <aside className="hidden xl:flex w-11 2xl:w-14 shrink-0 flex-col items-center self-stretch border-l border-aday-ink/5 pt-10 lg:pt-12">
      <BrandRail rotate="rotate-6" />
    </aside>
  );
};

export default BrandsSideRails;
