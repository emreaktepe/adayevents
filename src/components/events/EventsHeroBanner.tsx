import React, { useEffect, useState } from 'react';

interface HeroSlide {
  imageUrl: string;
  linkUrl?: string;
  embedHtml?: string;
}

interface EventsHeroBannerProps {
  slides: HeroSlide[];
}

const EventsHeroBanner: React.FC<EventsHeroBannerProps> = ({ slides }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const slide = slides[index];

  const imageContent = slide.embedHtml ? (
    <div
      className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
      dangerouslySetInnerHTML={{ __html: slide.embedHtml }}
    />
  ) : (
    <img
      src={slide.imageUrl}
      alt="Etkinlikler"
      className="w-full h-full object-cover"
    />
  );

  const banner = (
    <div className="relative w-full aspect-[16/5] max-h-[280px] overflow-hidden bg-gray-900">
      {imageContent}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 px-6 sm:px-8 pb-6 pt-16">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Etkinlikler</h1>
        <p className="mt-1 text-sm text-white/80 max-w-lg">
          A DAY Events pop-up market ve topluluk etkinlikleri.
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

  if (slide.linkUrl) {
    return (
      <a href={slide.linkUrl} target="_blank" rel="noreferrer" className="block">
        {banner}
      </a>
    );
  }

  return banner;
};

export default EventsHeroBanner;
