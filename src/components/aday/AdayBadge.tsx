import React from 'react';

interface AdayBadgeProps {
  size?: number;
  className?: string;
}

/** A DAY yuvarlak rozet motifi — mavi daire, kırmızı yazı */
const AdayBadge: React.FC<AdayBadgeProps> = ({ size = 40, className = '' }) => (
  <div
    className={`rounded-full bg-aday-blue flex flex-col items-center justify-center leading-none text-aday-red font-display font-extrabold shadow-sticker-sm ${className}`}
    style={{ width: size, height: size }}
    aria-hidden
  >
    <span style={{ fontSize: size * 0.3 }}>A</span>
    <span style={{ fontSize: size * 0.24 }} className="tracking-tight">
      DAY
    </span>
  </div>
);

export default AdayBadge;
