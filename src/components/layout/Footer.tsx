import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram } from 'lucide-react';
import BrandStrip from '../aday/BrandStrip';
import AdayBadge from '../aday/AdayBadge';

const Footer: React.FC = () => (
  <footer className="bg-white border-t border-aday-ink/10 mt-auto">
    <BrandStrip height="h-1" />
    <div className="container-responsive py-10">
      <div className="grid md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <AdayBadge size={40} />
            <span className="font-display font-bold text-aday-ink">A DAY Events</span>
          </div>
          <p className="text-sm leading-relaxed font-medium">
            <span className="text-aday-blue">For Good People</span>
            <span className="text-aday-ink/30"> • </span>
            <span className="text-aday-red">For Cool Finds</span>
            <span className="text-aday-ink/30"> • </span>
            <span className="text-aday-pink">For Kind Hearts</span>
          </p>
        </div>
        <div>
          <h3 className="font-display font-bold text-aday-ink mb-3">Keşfet</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/markalar" className="text-gray-600 hover:text-aday-blue">Markalar</Link></li>
            <li><Link to="/etkinlikler" className="text-gray-600 hover:text-aday-blue">Etkinlikler</Link></li>
            <li><Link to="/kayit" className="text-gray-600 hover:text-aday-blue">Topluluğa Katıl</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display font-bold text-aday-ink mb-3">İletişim</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/iletisim" className="text-gray-600 hover:text-aday-blue">Bize Ulaşın</Link></li>
            <li>
              <a href="https://instagram.com/adayevents" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-gray-600 hover:text-aday-blue">
                <Instagram className="w-4 h-4" /> @adayevents
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-aday-ink/10 mt-8 pt-6 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} A DAY Events. Tüm hakları saklıdır.
      </div>
    </div>
  </footer>
);

export default Footer;
