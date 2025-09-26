import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-secondary text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center">
              <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center text-secondary font-bold">
                BÜ
              </div>
              <div className="ml-3 text-xl font-semibold">
                Bilgi Alumni
              </div>
            </div>
            <p className="text-gray-300 text-sm">
              İstanbul Bilgi Üniversitesi Mezunlar Derneği, mezunlar arasında iletişim ve dayanışmayı güçlendirmek için kurulmuştur.
            </p>
            <div className="flex space-x-4">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white">
                <Facebook size={20} />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white">
                <Twitter size={20} />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white">
                <Instagram size={20} />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white">
                <Linkedin size={20} />
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Hızlı Bağlantılar</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/about" className="text-gray-300 hover:text-white text-sm">Hakkımızda</Link>
              </li>
              <li>
                <Link to="/events" className="text-gray-300 hover:text-white text-sm">Etkinlikler</Link>
              </li>
              <li>
                <Link to="/alumni" className="text-gray-300 hover:text-white text-sm">Mezunlar</Link>
              </li>
              <li>
                <Link to="/jobs" className="text-gray-300 hover:text-white text-sm">Kariyer</Link>
              </li>
              <li>
                <Link to="/news" className="text-gray-300 hover:text-white text-sm">Haberler</Link>
              </li>
              <li>
                <Link to="/forum" className="text-gray-300 hover:text-white text-sm">Forum</Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Üyelik</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/membership/benefits" className="text-gray-300 hover:text-white text-sm">Üyelik Avantajları</Link>
              </li>
              <li>
                <Link to="/membership/join" className="text-gray-300 hover:text-white text-sm">Üye Ol</Link>
              </li>
              <li>
                <Link to="/membership/renew" className="text-gray-300 hover:text-white text-sm">Üyelik Yenileme</Link>
              </li>
              <li>
                <Link to="/donate" className="text-gray-300 hover:text-white text-sm">Bağış Yap</Link>
              </li>
              <li>
                <Link to="/faq" className="text-gray-300 hover:text-white text-sm">Sık Sorulan Sorular</Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">İletişim</h3>
            <ul className="space-y-3">
              <li className="flex items-start">
                <MapPin size={18} className="mr-2 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-300">
                  Eski Silahtarağa Elektrik Santralı, Kazım Karabekir Cad. No: 2/13, 34060 Eyüpsultan, İstanbul
                </span>
              </li>
              <li className="flex items-center">
                <Phone size={18} className="mr-2 flex-shrink-0" />
                <span className="text-sm text-gray-300">+90 212 311 50 00</span>
              </li>
              <li className="flex items-center">
                <Mail size={18} className="mr-2 flex-shrink-0" />
                <a href="mailto:alumni@bilgi.edu.tr" className="text-sm text-gray-300 hover:text-white">
                  alumni@bilgi.edu.tr
                </a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-700 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-400">
              &copy; {new Date().getFullYear()} İstanbul Bilgi Üniversitesi Mezunlar Derneği. Tüm hakları saklıdır.
            </p>
            <div className="mt-4 md:mt-0 flex space-x-6">
              <Link to="/privacy-policy" className="text-sm text-gray-400 hover:text-white">
                Gizlilik Politikası
              </Link>
              <Link to="/terms-of-service" className="text-sm text-gray-400 hover:text-white">
                Kullanım Koşulları
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
