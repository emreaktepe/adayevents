import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { heroService, HeroSlide } from '../../services/heroService';

const Hero: React.FC = () => {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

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

  const next = () => setIndex((prev) => (prev + 1) % Math.max(slides.length, 1));
  const prev = () => setIndex((prev) => (prev - 1 + Math.max(slides.length, 1)) % Math.max(slides.length, 1));

  const currentImage = useMemo(() => {
    return slides[index]?.imageUrl || 'https://images.pexels.com/photos/267885/pexels-photo-267885.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2';
  }, [slides, index]);

  return (
    <div className="w-full">
      <div
        className="relative bg-secondary overflow-hidden h-[450px] max-w-[1360px] mx-auto"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="absolute inset-0">
        {slides[index]?.embedHtml ? (
          <div className="w-full h-full">
            <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: slides[index].embedHtml as string }} />
          </div>
        ) : (
          <>
            <img
              src={currentImage}
              alt="Istanbul Bilgi University Campus"
              className="w-full h-full object-cover transition-opacity duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-secondary-900 to-secondary-700 opacity-50" />
          </>
        )}
        </div>

        <div className="relative h-full px-4 sm:px-6 lg:px-8 flex items-center">
         <div className="md:ml-auto md:w-1/2 md:pl-10">
           {slides[index]?.showCard ? (
             <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl">
               <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                 Bilgi Mezunlar Ağı
               </h1>
               <p className="mt-6 max-w-3xl text-lg text-gray-200">
                 İstanbul Bilgi Üniversitesi mezunları olarak, bilgi ve deneyimlerimizi paylaşarak birbirimize destek olmak, 
                 profesyonel ağımızı genişletmek ve üniversitemizin geleceğine katkıda bulunmak için bir araya geliyoruz.
               </p>
               <div className="mt-6 flex flex-wrap gap-3">
                 <Link to="/register">
                   <Button size="lg">Hemen Katıl</Button>
                 </Link>
                 <Link to="/about">
                   <Button variant="outline" size="lg" className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white border-white">Daha Fazla Bilgi</Button>
                 </Link>
                 {slides[index]?.linkUrl && (
                   <a href={slides[index].linkUrl} target="_blank" rel="noreferrer">
                     <Button variant="outline" size="lg" className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white border-white">Detayları İncele</Button>
                   </a>
                 )}
               </div>
             </div>
          ) : null}
          {(!slides[index]?.showCard && slides[index]?.linkUrl) && (
            <a href={slides[index].linkUrl as string} target="_blank" rel="noreferrer" className="absolute bottom-6 right-6">
              <Button variant="outline" size="lg" className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white border-white">Detayları İncele</Button>
            </a>
          )}
         </div>
        {/* Controls & Dots */}
        {slides.length > 1 && (
          <>
            {/* Arrows */}
            <button
              aria-label="Önceki"
              onClick={prev}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full w-10 h-10 flex items-center justify-center"
            >
              ‹
            </button>
            <button
              aria-label="Sonraki"
              onClick={next}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full w-10 h-10 flex items-center justify-center"
            >
              ›
            </button>
            {/* Dots */}
            <div className="absolute left-1/2 -translate-x-1/2 bottom-6 flex gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  className={`h-2.5 w-2.5 rounded-full ${i === index ? 'bg-white' : 'bg-white/40'} hover:bg-white`}
                  aria-label={`Slayt ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  );
};

export default Hero;

