import React, { useEffect, useState } from 'react';
import AdayBadge from './AdayBadge';
import { heroPosterService, pickRandom, type HeroPoster } from '../../services/heroPosterService';

/** Kolajdaki 3 sticker kartının sabit yerleşim/animasyon ayarları */
const SLOTS = [
  { rotate: '-6deg', position: 'top-0 right-8', width: 'w-44 xl:w-52', delay: '0s', z: 'z-20', ring: false },
  { rotate: '6deg', position: 'top-20 right-0', width: 'w-40 xl:w-48', delay: '1.4s', z: 'z-10', ring: true },
  { rotate: '-9deg', position: 'bottom-0 left-2', width: 'w-40 xl:w-48', delay: '0.7s', z: 'z-30', ring: false },
] as const;

const HeroBrandCollage: React.FC = () => {
  const [posters, setPosters] = useState<HeroPoster[]>([]);

  useEffect(() => {
    let active = true;
    heroPosterService.getActivePosters().then((all) => {
      if (active) setPosters(pickRandom(all, 3));
    });
    return () => {
      active = false;
    };
  }, []);

  if (posters.length === 0) return null;

  return (
    <div className="relative w-full h-[400px] xl:h-[460px]">
      {/* neon pembe parıltı — derinlik */}
      <div className="absolute top-12 right-16 w-60 h-60 rounded-full bg-aday-pink/25 blur-3xl" aria-hidden />
      <div className="absolute bottom-8 left-6 w-48 h-48 rounded-full bg-aday-blue/15 blur-3xl" aria-hidden />

      {posters.map((poster, i) => {
        const slot = SLOTS[i % SLOTS.length];
        return (
          <div
            key={poster.id}
            className={`absolute ${slot.position} ${slot.width} ${slot.z} animate-float`}
            style={{ animationDelay: slot.delay }}
          >
            <div
              className={`rounded-2xl overflow-hidden bg-white shadow-sticker border-2 border-white ${
                slot.ring ? 'ring-2 ring-aday-pink' : ''
              }`}
              style={{ transform: `rotate(${slot.rotate})` }}
            >
              <img
                src={poster.image_url}
                alt={poster.title || 'A DAY Events pop-up market'}
                loading="lazy"
                className="w-full aspect-[3/4] object-cover"
              />
            </div>
          </div>
        );
      })}

      {/* süzülen A DAY rozeti */}
      <div className="absolute top-2 left-0 z-40 animate-float-soft" style={{ animationDelay: '0.9s' }}>
        <AdayBadge size={60} />
      </div>
    </div>
  );
};

export default HeroBrandCollage;
