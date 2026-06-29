import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Slide {
  src: string;
  caption: string;
  tag?: string;
}

const SLIDES: Slide[] = [
  { src: '/aday-brand/coming-soon.png', caption: 'Coming Soon', tag: 'Yeni Sezon' },
  { src: '/aday-brand/meet-the-brand.png', caption: 'Meet the Brand', tag: 'Markalar' },
  { src: '/aday-brand/pop-up-bag.png', caption: 'Pop-Up Market', tag: 'Etkinlik' },
  { src: '/aday-brand/monk-poster.png', caption: 'A DAY at The Monk', tag: 'Afiş' },
  { src: '/aday-brand/hanger.png', caption: 'Vintage & Tasarım', tag: 'Keşfet' },
  { src: '/aday-brand/doors.png', caption: 'Kapıyı Aç, Keşfet', tag: 'Stil' },
  { src: '/aday-brand/shopping-bag.png', caption: 'İyi Şeyler Burada', tag: 'İllüstrasyon' },
  { src: '/aday-brand/pets.png', caption: 'Patili Dostlar', tag: 'Topluluk' },
];

const AdayUniverseCarousel: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const scroll = useCallback((dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('[data-slide]');
    const step = card ? card.offsetWidth + 20 : el.clientWidth * 0.8;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (dir === 1 && atEnd) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: step * dir, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => scroll(1), 3500);
    return () => clearInterval(id);
  }, [scroll, paused]);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-aday-ink/10 bg-aday-blue">
      {/* dekoratif marka şeridi */}
      <div className="absolute inset-x-0 top-0 h-1.5 flex">
        <span className="flex-1 bg-aday-red" />
        <span className="flex-1 bg-aday-yellow" />
        <span className="flex-1 bg-aday-pink" />
        <span className="flex-1 bg-aday-cream" />
      </div>

      <div className="px-6 sm:px-8 pt-8 pb-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            {/* A DAY rozet motifi */}
            <div className="flex-shrink-0 w-14 h-14 rounded-full bg-aday-cream flex flex-col items-center justify-center leading-none shadow-sticker-sm">
              <span className="font-display font-extrabold text-aday-red text-sm">A</span>
              <span className="font-display font-extrabold text-aday-red text-xs tracking-tight">DAY</span>
            </div>
            <div>
              <p className="text-aday-pink font-bold text-xs uppercase tracking-[0.2em]">
                Pop-Up Market
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                A DAY Events Evreni
              </h2>
            </div>
          </div>
          <p className="text-white/70 text-sm max-w-xs hidden sm:block">
            Afişlerimiz, illüstrasyonlarımız ve market anlarımızdan kareler.
          </p>
        </div>
      </div>

      {/* slayt şeridi */}
      <div
        ref={trackRef}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="flex gap-5 overflow-x-auto px-6 sm:px-8 pb-8 snap-x snap-mandatory scroll-smooth no-scrollbar"
        style={{ scrollbarWidth: 'none' }}
      >
        {SLIDES.map((slide) => (
          <figure
            key={slide.src}
            data-slide
            className="group relative snap-start flex-shrink-0 w-[200px] sm:w-[230px] aspect-[4/5] rounded-2xl overflow-hidden bg-aday-cream shadow-lg ring-2 ring-transparent hover:ring-aday-pink transition-all duration-300"
          >
            <img
              src={slide.src}
              alt={slide.caption}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-aday-ink/70 via-transparent to-transparent opacity-80" />
            {slide.tag && (
              <span className="absolute top-3 left-3 bg-aday-pink text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                {slide.tag}
              </span>
            )}
            <figcaption className="absolute bottom-3 left-3 right-3 text-white font-display font-bold text-sm drop-shadow">
              {slide.caption}
            </figcaption>
          </figure>
        ))}
      </div>

      {/* kontroller */}
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label="Önceki"
        className="absolute left-3 top-[58%] -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-aday-ink flex items-center justify-center shadow-md hover:bg-white hover:scale-105 transition-all"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label="Sonraki"
        className="absolute right-3 top-[58%] -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-aday-ink flex items-center justify-center shadow-md hover:bg-white hover:scale-105 transition-all"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </section>
  );
};

export default AdayUniverseCarousel;
