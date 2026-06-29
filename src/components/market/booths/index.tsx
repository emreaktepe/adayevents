import React, { useId } from 'react';

export interface BoothArtProps {
  accent: string;
  logoUrl?: string | null;
  name: string;
  className?: string;
}

const INK = '#2A2620';
const WOOD = '#EFE9DF';
const WOOD_DARK = '#E0D8CB';
const SHADOW = 'rgba(42, 38, 32, 0.10)';

/** Verilen poligonu çizgili (accent + beyaz) dolduran yardımcı */
const StripedShape: React.FC<{
  clipId: string;
  points: string;
  accent: string;
  base?: string;
  stripe?: number;
}> = ({ clipId, points, accent, base = '#ffffff', stripe = 11 }) => {
  const stripes: React.ReactNode[] = [];
  for (let x = -20; x < 240; x += stripe * 2) {
    stripes.push(<rect key={x} x={x} y={0} width={stripe} height={240} fill={accent} />);
  }
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <polygon points={points} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x={-20} y={0} width={260} height={240} fill={base} />
        {stripes}
      </g>
      <polygon points={points} fill="none" stroke={INK} strokeOpacity={0.12} strokeWidth={1.5} />
    </>
  );
};

/** Aşağı bakan üçgen "fisto" dizisi (tente eteği) */
const Scallops: React.FC<{ x: number; y: number; width: number; count: number; depth: number; accent: string }> = ({
  x,
  y,
  width,
  count,
  depth,
  accent,
}) => {
  const w = width / count;
  const teeth: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const sx = x + i * w;
    teeth.push(
      <polygon
        key={i}
        points={`${sx},${y} ${sx + w},${y} ${sx + w / 2},${y + depth}`}
        fill={i % 2 === 0 ? accent : '#ffffff'}
      />
    );
  }
  return <g>{teeth}</g>;
};

/** Marka tabelası (logo veya baş harf) */
const Signboard: React.FC<{
  clipId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  logoUrl?: string | null;
  name: string;
  accent: string;
}> = ({ clipId, x, y, w, h, logoUrl, name, accent }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={8} fill="#ffffff" stroke={INK} strokeOpacity={0.15} strokeWidth={1.5} />
    <rect x={x} y={y} width={w} height={4} rx={2} fill={accent} />
    {logoUrl ? (
      <>
        <defs>
          <clipPath id={clipId}>
            <rect x={x + 6} y={y + 8} width={w - 12} height={h - 14} rx={6} />
          </clipPath>
        </defs>
        <image
          href={logoUrl}
          x={x + 6}
          y={y + 8}
          width={w - 12}
          height={h - 14}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />
      </>
    ) : (
      <text
        x={x + w / 2}
        y={y + h / 2 + 7}
        textAnchor="middle"
        fontSize={Math.min(w, h) * 0.5}
        fontWeight={700}
        fill={accent}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {name.charAt(0).toUpperCase()}
      </text>
    )}
  </g>
);

const GroundShadow: React.FC = () => (
  <ellipse cx={110} cy={218} rx={86} ry={11} fill={SHADOW} />
);

const VIEWBOX = '0 0 220 240';

/* ------------------------------------------------------------------ */
/* Varyant 1: Çizgili sivri çadır (peaked tent)                        */
/* ------------------------------------------------------------------ */
export const PeakedTentBooth: React.FC<BoothArtProps> = ({ accent, logoUrl, name, className }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox={VIEWBOX} className={className} role="img" aria-label={name}>
      <GroundShadow />
      {/* gövde / tezgah */}
      <polygon points="58,150 162,150 150,206 70,206" fill={WOOD} stroke={INK} strokeOpacity={0.12} strokeWidth={1.5} />
      <polygon points="150,206 162,150 178,158 166,214" fill={WOOD_DARK} stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
      <rect x={84} y={168} width={52} height={38} rx={4} fill="#ffffff" stroke={INK} strokeOpacity={0.12} strokeWidth={1.2} />
      {/* sivri çatı (iki yüz) */}
      <StripedShape clipId={`${uid}-l`} points="110,40 54,150 110,150" accent={accent} stripe={10} />
      <StripedShape clipId={`${uid}-r`} points="110,40 110,150 166,150" accent={accent} base="#F5F1EA" stripe={10} />
      <line x1={110} y1={40} x2={110} y2={150} stroke={INK} strokeOpacity={0.12} strokeWidth={1.5} />
      <Scallops x={54} y={150} width={112} count={8} depth={9} accent={accent} />
      {/* finial */}
      <circle cx={110} cy={38} r={5} fill={accent} stroke="#fff" strokeWidth={1.5} />
      {/* tabela */}
      <Signboard clipId={`${uid}-s`} x={80} y={104} w={60} h={40} logoUrl={logoUrl} name={name} accent={accent} />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Varyant 2: Tenteli tezgah (awning stall)                            */
/* ------------------------------------------------------------------ */
export const AwningStallBooth: React.FC<BoothArtProps> = ({ accent, logoUrl, name, className }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox={VIEWBOX} className={className} role="img" aria-label={name}>
      <GroundShadow />
      {/* tezgah kutusu (izometrik) */}
      <polygon points="46,150 60,140 188,140 174,150" fill="#ffffff" stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
      <polygon points="174,150 188,140 188,198 174,208" fill={WOOD_DARK} stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
      <rect x={46} y={150} width={128} height={58} rx={3} fill={WOOD} stroke={INK} strokeOpacity={0.12} strokeWidth={1.5} />
      <line x1={46} y1={178} x2={174} y2={178} stroke={INK} strokeOpacity={0.08} strokeWidth={1} />
      {/* direkler */}
      <rect x={52} y={96} width={5} height={56} fill={WOOD_DARK} />
      <rect x={166} y={96} width={5} height={56} fill={WOOD_DARK} />
      {/* tente */}
      <StripedShape clipId={`${uid}-a`} points="38,70 184,70 184,96 38,96" accent={accent} stripe={12} />
      <Scallops x={38} y={96} width={146} count={9} depth={10} accent={accent} />
      {/* tabela (asılı) */}
      <line x1={84} y1={96} x2={84} y2={104} stroke={INK} strokeOpacity={0.3} strokeWidth={1.5} />
      <line x1={138} y1={96} x2={138} y2={104} stroke={INK} strokeOpacity={0.3} strokeWidth={1.5} />
      <Signboard clipId={`${uid}-s`} x={78} y={104} w={66} h={40} logoUrl={logoUrl} name={name} accent={accent} />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Varyant 3: Konik çatılı kiosk                                       */
/* ------------------------------------------------------------------ */
export const KioskBooth: React.FC<BoothArtProps> = ({ accent, logoUrl, name, className }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox={VIEWBOX} className={className} role="img" aria-label={name}>
      <GroundShadow />
      {/* gövde */}
      <rect x={66} y={120} width={88} height={88} rx={8} fill={WOOD} stroke={INK} strokeOpacity={0.12} strokeWidth={1.5} />
      <polygon points="154,120 166,128 166,200 154,208" fill={WOOD_DARK} stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
      {/* açık servis penceresi */}
      <rect x={78} y={150} width={64} height={50} rx={4} fill="#ffffff" stroke={INK} strokeOpacity={0.12} strokeWidth={1.2} />
      {/* konik çizgili çatı */}
      <StripedShape clipId={`${uid}-c`} points="110,52 56,116 164,116" accent={accent} stripe={11} />
      <Scallops x={56} y={116} width={108} count={8} depth={9} accent={accent} />
      <rect x={54} y={114} width={112} height={6} rx={3} fill="#ffffff" stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
      <circle cx={110} cy={50} r={5} fill={accent} stroke="#fff" strokeWidth={1.5} />
      {/* tabela */}
      <Signboard clipId={`${uid}-s`} x={80} y={122} w={60} h={26} logoUrl={logoUrl} name={name} accent={accent} />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Varyant 4: Food-truck                                               */
/* ------------------------------------------------------------------ */
export const FoodTruckBooth: React.FC<BoothArtProps> = ({ accent, logoUrl, name, className }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox={VIEWBOX} className={className} role="img" aria-label={name}>
      <GroundShadow />
      {/* gövde */}
      <rect x={30} y={120} width={134} height={66} rx={12} fill="#ffffff" stroke={INK} strokeOpacity={0.14} strokeWidth={1.5} />
      {/* kabin */}
      <path
        d="M164,134 h22 a8,8 0 0 1 8,8 v36 a8,8 0 0 1 -8,8 h-22 z"
        fill={WOOD}
        stroke={INK}
        strokeOpacity={0.14}
        strokeWidth={1.5}
      />
      <rect x={168} y={140} width={20} height={16} rx={3} fill="#CFE4F2" stroke={INK} strokeOpacity={0.12} strokeWidth={1} />
      {/* üst tabela kutusu */}
      <rect x={36} y={104} width={120} height={18} rx={5} fill={accent} />
      {/* servis tentesi */}
      <StripedShape clipId={`${uid}-a`} points="44,86 140,86 140,104 44,104" accent={accent} stripe={11} />
      <Scallops x={44} y={104} width={96} count={7} depth={8} accent={accent} />
      {/* servis penceresi + tabela */}
      <rect x={50} y={128} width={92} height={44} rx={5} fill={WOOD} stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
      <Signboard clipId={`${uid}-s`} x={64} y={132} w={64} h={34} logoUrl={logoUrl} name={name} accent={accent} />
      {/* tekerlekler */}
      <circle cx={66} cy={188} r={15} fill={INK} />
      <circle cx={66} cy={188} r={6} fill="#fff" />
      <circle cx={150} cy={188} r={15} fill={INK} />
      <circle cx={150} cy={188} r={6} fill="#fff" />
    </svg>
  );
};

export const BOOTH_VARIANTS: React.FC<BoothArtProps>[] = [
  AwningStallBooth,
  PeakedTentBooth,
  KioskBooth,
  FoodTruckBooth,
];

/** Kategori + index'e göre deterministik stant tipi seçer */
export function pickBoothVariant(index: number, category?: string): React.FC<BoothArtProps> {
  if (category === 'gida') return FoodTruckBooth;
  return BOOTH_VARIANTS[index % BOOTH_VARIANTS.length];
}
