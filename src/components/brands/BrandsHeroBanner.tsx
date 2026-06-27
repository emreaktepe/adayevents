import React, { useEffect, useState } from 'react';
import { HeroSlide } from '../../services/heroService';

interface BrandsHeroBannerProps {
  slides?: HeroSlide[];
}

const BrandsHeroBanner: React.FC<BrandsHeroBannerProps> = ({ slides = [] }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % slides.length), 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[index];
  const hasSlide = slides.length > 0;

  return (
    <div className="relative w-full aspect-[16/5] max-h-[280px] overflow-hidden bg-gradient-to-br from-[#E30613] to-red-800">
      {hasSlide && slide ? (
        <>
          {slide.embedHtml ? (
            <div
              className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
              dangerouslySetInnerHTML={{ __html: slide.embedHtml }}
            />
          ) : (
            <img src={slide.imageUrl} alt="Bilgili Markalar" className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        </>
      ) : (
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,white_0%,transparent_50%)]" />
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 px-6 sm:px-8 pb-6 pt-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/70">#Bilgimezun</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Bilgili Markalar</h1>
        <p className="mt-1 text-sm text-white/80 max-w-lg">
          Bilgi mezunlarının kurduğu markaları keşfedin. Pop-up market&apos;te buluşuyoruz.
        </p>
      </div>

      {slides.length > 1 && (
        <div className="absolute bottom-4 right-6 flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/70'
              }`}
              aria-label={`Slayt ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BrandsHeroBanner;
