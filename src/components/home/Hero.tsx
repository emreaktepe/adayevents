import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { heroService, HeroSlide } from '../../services/heroService';

// Varsayılan fallback görsel
const DEFAULT_HERO_IMAGE = 'https://images.pexels.com/photos/267885/pexels-photo-267885.jpeg?auto=compress&cs=tinysrgb&w=1920&h=600&dpr=2';

const Hero: React.FC = () => {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    heroService.getActiveSlides().then(setSlides).catch(() => {
      setSlides([]);
    });
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  // Slide değiştiğinde loading durumunu sıfırla
  useEffect(() => {
    setImageLoaded(false);
  }, [index]);

  const next = () => setIndex((prev) => (prev + 1) % Math.max(slides.length, 1));
  const prev = () => setIndex((prev) => (prev - 1 + Math.max(slides.length, 1)) % Math.max(slides.length, 1));

  const currentImage = useMemo(() => {
    return slides[index]?.imageUrl || DEFAULT_HERO_IMAGE;
  }, [slides, index]);

  return (
    <div className="w-full">
      {/* 
        HERO GÖRSEL BOYUTLARI:
        - Önerilen boyut: 1920x600 piksel (3.2:1 oran)
        - Minimum boyut: 1280x400 piksel
        - Maksimum dosya boyutu: 500KB (optimizasyon için)
        - Desteklenen formatlar: JPG, PNG, WebP
        - WebP formatı önerilir (daha küçük dosya boyutu)
        
        Görseller Supabase 'hero_slides' tablosundan çekilir.
        Admin panelinden yönetilir.
      */}
      {/*
        Çerçeve oranı sabit (aspect-ratio) olduğu için zoom/genişlik değişiminde
        banner orantılı ölçeklenir; görsel kırpma bölgesi kaymaz.
        İçerik (kart) normal akışta olduğundan aspect yüksekliğinden uzunsa
        konteyner büyür, kart asla kesilmez.
      */}
      <div
        className="relative overflow-hidden w-full bg-gray-900 aspect-[16/9] sm:aspect-[16/7] lg:aspect-[16/5] max-h-[560px] flex items-center"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Arka plan - koyu renk (görsel yüklenene kadar) */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
        
        <div className="absolute inset-0">
        {slides[index]?.embedHtml ? (
          <div className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover">
            <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: slides[index].embedHtml as string }} />
          </div>
        ) : (
          <>
            {/* Ana görsel */}
            <div className="w-full h-full relative">
              {/* Loading placeholder */}
              {!imageLoaded && (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                  <div className="animate-pulse flex flex-col items-center">
                    <div className="w-16 h-16 bg-gray-700 rounded-full mb-4"></div>
                    <div className="h-4 w-32 bg-gray-700 rounded"></div>
                  </div>
                </div>
              )}
              <img
                src={currentImage}
                alt="Istanbul Bilgi University"
                className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                style={{
                  objectFit: 'cover',
                  objectPosition: 'center center'
                }}
                onLoad={() => setImageLoaded(true)}
                onError={(e) => {
                  const img = e.target as HTMLImageElement;
                  if (img.src !== DEFAULT_HERO_IMAGE) {
                    img.src = DEFAULT_HERO_IMAGE;
                  }
                  setImageLoaded(true);
                }}
              />
            </div>
            {/* Gradient overlay - görsel üzerine hafif karartma */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40" />
          </>
        )}
        </div>

        <div className="relative w-full px-3 xs:px-4 sm:px-6 lg:px-8 py-4 xs:py-5 sm:py-6">
         <div className="w-full flex justify-end">
           {slides[index]?.showCard ? (
             <div className="bg-black/50 backdrop-blur-sm border border-white/20 rounded-xl sm:rounded-2xl p-3 xs:p-4 sm:p-6 lg:p-8 shadow-2xl max-w-md sm:max-w-lg md:max-w-xl">
               <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
                 Bilgi Mezunlar Ağı
               </h1>
               <p className="mt-2 xs:mt-3 sm:mt-4 text-xs xs:text-sm sm:text-base text-gray-200 leading-relaxed">
                 İstanbul Bilgi Üniversitesi mezunları olarak, bilgi ve deneyimlerimizi paylaşarak birbirimize destek olmak, 
                 profesyonel ağımızı genişletmek ve üniversitemizin geleceğine katkıda bulunmak için bir araya geliyoruz.
               </p>
               <div className="mt-3 xs:mt-4 flex flex-col xs:flex-row gap-2 xs:gap-3">
                 <Link to="/register" className="flex-1">
                   <Button size="sm" className="w-full text-xs xs:text-sm py-2">
                     Hemen Katıl
                   </Button>
                 </Link>
                 <Link to="/about" className="flex-1">
                   <Button variant="outline" size="sm" className="w-full bg-white/20 hover:bg-white/30 text-white border-white/50 text-xs xs:text-sm py-2">
                     Daha Fazla Bilgi
                   </Button>
                 </Link>
                 {slides[index]?.linkUrl && (
                   <a href={slides[index].linkUrl} target="_blank" rel="noreferrer" className="flex-1">
                     <Button variant="outline" size="sm" className="w-full bg-white/20 hover:bg-white/30 text-white border-white/50 text-xs xs:text-sm py-2">
                       Detayları İncele
                     </Button>
                   </a>
                 )}
               </div>
             </div>
          ) : null}
         </div>
        </div>
        {(!slides[index]?.showCard && slides[index]?.linkUrl) && (
          <a href={slides[index].linkUrl as string} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 xs:bottom-4 xs:right-4 sm:bottom-6 sm:right-6">
            <Button variant="outline" size="sm" className="bg-white/20 hover:bg-white/30 text-white border-white/50 text-xs xs:text-sm">
              Detayları İncele
            </Button>
          </a>
        )}
        {/* Controls & Dots */}
        {slides.length > 1 && (
          <>
            {/* Arrows */}
            <button
              aria-label="Önceki"
              onClick={prev}
              className="absolute left-1 xs:left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 md:w-10 md:h-10 flex items-center justify-center text-xs xs:text-sm sm:text-base transition-all duration-200 hover:scale-110"
            >
              ‹
            </button>
            <button
              aria-label="Sonraki"
              onClick={next}
              className="absolute right-1 xs:right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 md:w-10 md:h-10 flex items-center justify-center text-xs xs:text-sm sm:text-base transition-all duration-200 hover:scale-110"
            >
              ›
            </button>
            {/* Dots */}
            <div className="absolute left-1/2 -translate-x-1/2 bottom-2 xs:bottom-3 sm:bottom-4 md:bottom-6 flex gap-1 xs:gap-1.5 sm:gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 w-1.5 xs:h-2 xs:w-2 sm:h-2.5 sm:w-2.5 rounded-full transition-all duration-200 hover:scale-125 ${
                    i === index ? 'bg-white shadow-lg' : 'bg-white/50 hover:bg-white/70'
                  }`}
                  aria-label={`Slayt ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Hero;

