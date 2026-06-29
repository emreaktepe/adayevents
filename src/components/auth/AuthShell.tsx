import React from 'react';
import { Link } from 'react-router-dom';
import BrandStrip from '../aday/BrandStrip';
import AdayBadge from '../aday/AdayBadge';
import HeroBrandCollage from '../aday/HeroBrandCollage';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const AuthShell: React.FC<AuthShellProps> = ({ title, subtitle, children, footer }) => (
  <div className="min-h-screen bg-aday-cream flex flex-col">
    <BrandStrip height="h-1.5" />

    <div className="flex-1 grid lg:grid-cols-2">
      {/* Sol — marka karşılama paneli (büyük ekran) */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-white p-10 xl:p-14 border-r border-aday-ink/10">
        {/* derinlik için neon parıltılar */}
        <div className="absolute -top-10 -left-10 w-64 h-64 rounded-full bg-aday-blue/10 blur-3xl" aria-hidden />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-aday-pink/10 blur-3xl" aria-hidden />

        {/* süzülen sticker kolajı (ana sayfa hero ile aynı) */}
        <div className="relative z-10 my-6 flex items-center justify-center">
          <div className="w-full max-w-sm">
            <HeroBrandCollage />
          </div>
        </div>

        {/* slogan */}
        <div className="relative z-10">
          <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight">
            <span className="text-aday-blue">For Good People</span>
            <br />
            <span className="text-aday-red">For Cool Finds</span>
            <br />
            <span className="text-aday-pink">For Kind Hearts</span>
          </h2>
          <p className="mt-4 text-aday-ink/60 max-w-sm">
            Yerel ve butik markaları keşfet, İstanbul&apos;un pop-up market topluluğuna katıl.
          </p>
        </div>
      </div>

      {/* Sağ — form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="lg:hidden inline-flex items-center justify-center mb-4">
              <AdayBadge size={60} className="shadow-sticker" />
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-aday-ink">{title}</h1>
            {subtitle && <p className="text-sm text-gray-500 mt-1.5">{subtitle}</p>}
          </div>

          <div className="relative overflow-hidden bg-white border border-aday-ink/10 rounded-2xl shadow-sticker-sm">
            <BrandStrip />
            <div className="p-6 sm:p-7">{children}</div>
          </div>

          {footer && <div className="mt-6 text-center text-sm text-gray-500">{footer}</div>}
        </div>
      </div>
    </div>
  </div>
);

export default AuthShell;
