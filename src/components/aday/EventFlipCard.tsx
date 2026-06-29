import React, { useState } from 'react';
import { ArrowRight, CalendarDays, Clock, MapPin, RotateCw, Sparkles } from 'lucide-react';
import type { AdayEvent } from '../../types/event';

interface EventFlipCardProps {
  event: AdayEvent;
  /** Kartın marka renk vurgusunu çeşitlendirmek için */
  accentIndex?: number;
  /** "Etkinlik Detaylarını Gör" butonuna basınca açılacak modal callback'i */
  onDetails?: (event: AdayEvent) => void;
}

const ACCENTS = [
  { text: 'text-aday-blue', btn: 'bg-aday-blue hover:bg-aday-blue-dark', chip: 'bg-aday-blue/10', glow: 'bg-aday-blue/15' },
  { text: 'text-aday-red', btn: 'bg-aday-red hover:bg-red-700', chip: 'bg-aday-red/10', glow: 'bg-aday-red/15' },
  { text: 'text-aday-pink', btn: 'bg-aday-pink hover:bg-pink-600', chip: 'bg-aday-pink/10', glow: 'bg-aday-pink/15' },
] as const;

const EventFlipCard: React.FC<EventFlipCardProps> = ({ event, accentIndex = 0, onDetails }) => {
  const [flipped, setFlipped] = useState(false);
  const accent = ACCENTS[accentIndex % ACCENTS.length];
  const date = new Date(event.start_date);

  const day = date.toLocaleDateString('tr-TR', { day: 'numeric' });
  const month = date.toLocaleDateString('tr-TR', { month: 'short' }).replace('.', '');
  const fullDate = date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const place = event.venue || event.location;

  const toggle = () => setFlipped((f) => !f);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  const handleDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDetails?.(event);
  };

  return (
    <div className="group h-[22rem] [perspective:1400px]">
      <div
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className={`relative w-full h-full cursor-pointer rounded-2xl transition-transform duration-500 [transform-style:preserve-3d] ${
          flipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* ÖN YÜZ */}
        <div className="absolute inset-0 overflow-hidden rounded-2xl bg-white border border-aday-ink/10 shadow-sticker-sm [backface-visibility:hidden]">
          {/* üst marka şeridi */}
          <div className="absolute inset-x-0 top-0 z-20 h-1.5 flex">
            <span className="flex-1 bg-aday-blue" />
            <span className="flex-1 bg-aday-red" />
            <span className="flex-1 bg-aday-yellow" />
            <span className="flex-1 bg-aday-pink" />
          </div>

          <div className="relative h-[62%] overflow-hidden bg-aday-cream">
            {event.cover_image_url ? (
              <img
                src={event.cover_image_url}
                alt={event.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <CalendarDays className="w-12 h-12 text-aday-ink/20" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            {/* tarih sticker rozeti */}
            <div className="absolute top-4 left-4 bg-white rounded-xl shadow-sticker-sm px-3 py-2 text-center leading-none rotate-[-4deg]">
              <span className={`block font-display text-2xl font-bold ${accent.text}`}>{day}</span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-aday-ink/60">{month}</span>
            </div>

            {event.category && (
              <span className="absolute top-4 right-4 bg-aday-ink/80 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-sm">
                {event.category}
              </span>
            )}
          </div>

          <div className="p-5 h-[38%] flex flex-col justify-between">
            <div>
              <h3 className="font-display font-bold text-lg leading-snug text-aday-ink line-clamp-2">{event.title}</h3>
              {place && (
                <p className="mt-1.5 text-sm text-aday-ink/60 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate">{place}</span>
                </p>
              )}
            </div>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${accent.text}`}>
              <RotateCw className="w-3.5 h-3.5" /> Detaylar için kartı çevir
            </span>
          </div>
        </div>

        {/* ARKA YÜZ */}
        <div className="absolute inset-0 overflow-hidden rounded-2xl bg-gradient-to-br from-white to-aday-cream text-aday-ink border border-aday-ink/10 shadow-sticker [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div className={`absolute -top-16 -right-16 w-48 h-48 rounded-full ${accent.glow} blur-2xl`} />
          <div className="absolute inset-x-0 top-0 h-1.5 flex">
            <span className="flex-1 bg-aday-blue" />
            <span className="flex-1 bg-aday-red" />
            <span className="flex-1 bg-aday-yellow" />
            <span className="flex-1 bg-aday-pink" />
          </div>

          <div className="relative h-full p-5 flex flex-col">
            <span className={`inline-flex w-fit items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${accent.chip} ${accent.text}`}>
              <Sparkles className="w-3 h-3" /> A DAY Events
            </span>

            <h3 className="mt-3 font-display font-bold text-xl leading-snug line-clamp-2 text-aday-ink">{event.title}</h3>

            <div className="mt-4 space-y-2.5 text-sm text-aday-ink/75">
              <p className="flex items-center gap-2.5">
                <CalendarDays className={`w-4 h-4 flex-shrink-0 ${accent.text}`} /> {fullDate}
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className={`w-4 h-4 flex-shrink-0 ${accent.text}`} /> {time}
              </p>
              {place && (
                <p className="flex items-center gap-2.5">
                  <MapPin className={`w-4 h-4 flex-shrink-0 ${accent.text}`} /> <span className="line-clamp-1">{place}</span>
                </p>
              )}
            </div>

            {event.description && (
              <p className="mt-3 text-sm text-aday-ink/55 line-clamp-3">{event.description}</p>
            )}

            <button
              type="button"
              onClick={handleDetails}
              className={`group/btn mt-auto inline-flex items-center justify-center gap-2 ${accent.btn} text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:-translate-y-0.5 transition-all shadow-sticker-sm`}
            >
              Etkinlik Detaylarını Gör
              <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventFlipCard;
