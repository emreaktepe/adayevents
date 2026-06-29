import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, MessageSquare } from 'lucide-react';

const Iletisim: React.FC = () => (
  <div className="bg-aday-cream min-h-screen">
    <div className="container-responsive py-16 max-w-2xl">
      <h1 className="font-display text-3xl font-bold text-aday-ink text-center mb-2">İletişim</h1>
      <p className="text-gray-600 text-center mb-10">A DAY Events topluluğu ile iletişime geçin</p>

      <div className="bg-aday-blue rounded-2xl p-8 text-white text-center mb-6 shadow-sticker-sm">
        <Mail className="w-10 h-10 mx-auto mb-3" />
        <h2 className="font-display font-bold text-xl mb-2">E-posta</h2>
        <a href="mailto:hello@adayevents.com" className="text-lg font-medium hover:underline">hello@adayevents.com</a>
      </div>

      <div className="bg-white border border-aday-ink/10 rounded-2xl p-6 text-center mb-6">
        <Instagram className="w-8 h-8 text-aday-red mx-auto mb-2" />
        <a href="https://instagram.com/adayevents" target="_blank" rel="noopener noreferrer" className="text-aday-blue hover:underline font-medium">@adayevents</a>
      </div>

      <div className="bg-white border border-aday-ink/10 rounded-2xl p-6 text-center">
        <MessageSquare className="w-8 h-8 text-aday-blue mx-auto mb-3" />
        <p className="text-gray-600 text-sm mb-4">Marka başvurusu veya etkinlik iş birlikleri için formu doldurun.</p>
        <Link to="/iletisim-formu" className="inline-flex items-center gap-2 bg-aday-red text-white px-5 py-2.5 rounded-xl font-medium hover:bg-secondary-600 transition-colors shadow-sticker-sm">
          İletişim Formu
        </Link>
      </div>
    </div>
  </div>
);

export default Iletisim;
