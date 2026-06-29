import React from 'react';

const FIGURE_COLORS = ['#1B4FD8', '#E5242A', '#F22F8C', '#F5C518', '#2A2620'];

const Person: React.FC<{ color: string; className?: string; style?: React.CSSProperties }> = ({
  color,
  className,
  style,
}) => (
  <svg viewBox="0 0 24 50" className={className} style={style} aria-hidden>
    <circle cx="12" cy="8" r="6" fill={color} />
    <path d="M5 50 C5 28 6 21 12 21 C18 21 19 28 19 50 Z" fill={color} />
  </svg>
);

interface Placed {
  left: string;
  bottom: string;
  w: number;
  color: number;
  flip?: boolean;
  opacity?: number;
}

const PEOPLE: Placed[] = [
  { left: '6%', bottom: '14%', w: 26, color: 0, opacity: 0.8 },
  { left: '15%', bottom: '9%', w: 34, color: 1, flip: true, opacity: 0.9 },
  { left: '30%', bottom: '16%', w: 22, color: 2, opacity: 0.7 },
  { left: '44%', bottom: '8%', w: 36, color: 4, opacity: 0.85 },
  { left: '58%', bottom: '15%', w: 24, color: 3, flip: true, opacity: 0.75 },
  { left: '70%', bottom: '10%', w: 32, color: 0, opacity: 0.9 },
  { left: '83%', bottom: '16%', w: 22, color: 1, opacity: 0.7 },
  { left: '92%', bottom: '9%', w: 34, color: 2, flip: true, opacity: 0.85 },
];

/** Sahneye atmosfer katan statik insan silüetleri (dekoratif) */
const MarketFigures: React.FC = () => (
  <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-56 sm:block" aria-hidden>
    {PEOPLE.map((p, i) => (
      <Person
        key={i}
        color={FIGURE_COLORS[p.color]}
        className="absolute"
        style={{
          left: p.left,
          bottom: p.bottom,
          width: p.w,
          opacity: p.opacity ?? 0.85,
          transform: p.flip ? 'scaleX(-1)' : undefined,
        }}
      />
    ))}
  </div>
);

export default MarketFigures;
