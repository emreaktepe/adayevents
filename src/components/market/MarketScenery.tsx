import React from 'react';
import MarketFigures from './MarketFigures';

const FLAG_COLORS = ['bg-aday-blue', 'bg-aday-red', 'bg-aday-yellow', 'bg-aday-pink'];
const FLAGS = Array.from({ length: 28 });

const CORNER_POSTERS = [
  { src: '/aday-brand/doors.png', className: 'top-24 left-4 w-20 rotate-[-8deg]' },
  { src: '/aday-brand/shopping-bag.png', className: 'bottom-44 left-8 w-24 rotate-[6deg]' },
  { src: '/aday-brand/hanger.png', className: 'top-28 right-6 w-20 rotate-[7deg]' },
  { src: '/aday-brand/pets.png', className: 'bottom-48 right-10 w-20 rotate-[-6deg]' },
];

/** Pop-up sokağı sahne dekoru: gökyüzü, flama dizisi, izometrik cadde, figürler ve afişler */
const MarketScenery: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
    {/* gökyüzü gradyanı + ışıltılar */}
    <div className="absolute inset-0 bg-gradient-to-b from-aday-cream via-white to-aday-cream" />
    <div className="absolute -top-16 left-1/4 h-96 w-96 rounded-full bg-aday-blue/10 blur-3xl" />
    <div className="absolute top-10 right-1/4 h-80 w-80 rounded-full bg-aday-pink/10 blur-3xl" />

    {/* flama / bayrak dizisi */}
    <div className="absolute inset-x-0 top-0">
      <div className="h-[3px] w-full bg-aday-ink/15" />
      <div className="flex w-full px-2">
        {FLAGS.map((_, i) => (
          <div
            key={i}
            className={`h-6 flex-1 ${FLAG_COLORS[i % FLAG_COLORS.length]} opacity-80`}
            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
          />
        ))}
      </div>
    </div>

    {/* izometrik cadde zemini */}
    <div className="absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-aday-ink/[0.10] via-aday-ink/[0.04] to-transparent" />
    <div className="absolute inset-x-0 bottom-[15rem] h-px bg-aday-ink/15" />
    <div
      className="absolute inset-x-0 bottom-16 h-7 opacity-30"
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, transparent 0 30px, rgba(42,38,32,0.22) 30px 64px)',
      }}
    />

    {/* figürler */}
    <MarketFigures />

    {/* köşe afiş sticker'ları */}
    {CORNER_POSTERS.map((p) => (
      <img
        key={p.src}
        src={p.src}
        alt=""
        loading="lazy"
        className={`absolute hidden rounded-xl opacity-70 shadow-[2px_2px_0_#1A1A1A] lg:block ${p.className}`}
      />
    ))}
  </div>
);

export default MarketScenery;
