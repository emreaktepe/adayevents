import React from 'react';

interface BrandsSideRailsProps {
  side: 'left' | 'right';
  label: string;
}

const letterClass =
  'block text-lg 2xl:text-xl font-bold leading-none text-transparent bg-clip-text bg-gradient-to-b from-[#E30613] via-red-600 to-red-400';

const StackedLetters: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center gap-[0.35rem] 2xl:gap-1.5" aria-hidden>
    {[...label.toLocaleUpperCase('tr-TR')].map((char, index) => (
      <span key={`${char}-${index}`} className={letterClass}>
        {char}
      </span>
    ))}
  </div>
);

const LetterRail: React.FC<{ label: string; align: 'left' | 'right' }> = ({ label, align }) => (
  <div
    className={`flex flex-1 w-full items-center pb-16 ${
      align === 'left' ? 'justify-start pl-0.5' : 'justify-end pr-0.5'
    }`}
  >
    <div className="flex flex-col items-center gap-4">
      <div className="w-px h-14 bg-gradient-to-b from-transparent via-[#E30613]/30 to-[#E30613]/55" />
      <StackedLetters label={label} />
      <div className="w-1 h-1 rounded-full bg-[#E30613]/45" />
      <div className="w-px h-14 bg-gradient-to-b from-[#E30613]/55 via-[#E30613]/30 to-transparent" />
    </div>
  </div>
);

/** Sol kenar: dikey harfler */
export const BrandsLeftRail: React.FC = () => (
  <aside className="hidden xl:flex w-14 2xl:w-16 shrink-0 flex-col self-stretch border-r border-red-100/70 pl-1 2xl:pl-2 pt-8 lg:pt-10">
    <LetterRail label="Bilgili" align="left" />
  </aside>
);

const BrandsSideRails: React.FC<BrandsSideRailsProps> = ({ side, label }) => {
  if (side === 'left') return <BrandsLeftRail />;

  return (
    <aside className="hidden xl:flex w-11 2xl:w-14 shrink-0 flex-col self-stretch border-l border-red-100/70 pr-1 2xl:pr-2 pt-8 lg:pt-10">
      <LetterRail label={label} align="right" />
    </aside>
  );
};

export default BrandsSideRails;
