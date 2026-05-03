import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import { FaLinkedin, FaYoutube, FaInstagram, FaSpotify } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#FDF5F3] border-t border-red-100">
      <div className="container-responsive py-10 lg:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 lg:gap-10 xl:gap-14">
          {/* Logo ve Açıklama - logo ve başlık 2x, açıklama aşağıda */}
          <div className="flex flex-col">
            <div className="flex items-center">
              <img 
                src="/logolar/logokırmızı.jpeg" 
                alt="İstanbul Bilgi Üniversitesi Mezunlar Derneği" 
                className="h-24 w-auto object-contain flex-shrink-0"
              />
              <div className="ml-4">
                <div className="text-[#E30613] font-bold text-xl leading-tight">İstanbul</div>
                <div className="text-[#E30613] font-bold text-xl leading-tight">Bilgi Üniversitesi</div>
                <div className="text-[#E30613] font-bold text-xl leading-tight">Mezunlar Derneği</div>
              </div>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed mt-8">
              İstanbul Bilgi Üniversitesi Mezunlar Derneği, mezunlar arasında iletişim ve dayanışmayı güçlendirmek için kurulmuştur.
            </p>
          </div>
          
          {/* Hızlı Bağlantılar - logo bölümünden uzak, Kurumsal'a yakın */}
          <div className="lg:ml-8 xl:ml-12">
            <h3 className="text-base font-bold text-[#E30613] mb-4">Hızlı Bağlantılar</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/kurumsal/hakkimizda" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Hakkımızda</Link>
              </li>
              <li>
                <Link to="/events" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Etkinlikler</Link>
              </li>
              <li>
                <Link to="/alumni" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Mezunlar</Link>
              </li>
              <li>
                <Link to="/jobs" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Kariyer</Link>
              </li>
              <li>
                <Link to="/news" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Haberler</Link>
              </li>
              <li>
                <Link to="/forum" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Forum</Link>
              </li>
            </ul>
          </div>
          
          {/* Kurumsal */}
          <div>
            <h3 className="text-base font-bold text-[#E30613] mb-4">Kurumsal</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/kurumsal/kurullar" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Kurullar</Link>
              </li>
              <li>
                <Link to="/kurumsal/dernek-logosu" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Dernek Logosu</Link>
              </li>
              <li>
                <Link to="/kurumsal/mezun-el-kitabi" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Mezun El Kitabı</Link>
              </li>
              <li>
                <Link to="/kurumsal/iletisim" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">İletişim</Link>
              </li>
              <li>
                <Link to="/kurumsal/aydinlatma-metni" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Aydınlatma Metni</Link>
              </li>
              <li>
                <Link to="/kurumsal/gizlilik-politikasi" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Gizlilik Politikası</Link>
              </li>
              <li>
                <Link to="/kurumsal/kullanim-kosullari" className="text-gray-600 hover:text-[#E30613] text-sm transition-colors">Kullanım Koşulları</Link>
              </li>
            </ul>
          </div>
          
          {/* İletişim */}
          <div>
            <h3 className="text-base font-bold text-[#E30613] mb-4">İletişim</h3>
            <ul className="space-y-3">
              <li className="flex items-start">
                <MapPin size={16} className="mr-2 mt-0.5 flex-shrink-0 text-[#E30613]" />
                <span className="text-sm text-gray-600">
                  Eski Silahtarağa Elektrik Santralı, Kazım Karabekir Cad. No: 2/13, 34060 Eyüpsultan, İstanbul
                </span>
              </li>
              <li className="flex items-center">
                <Phone size={16} className="mr-2 flex-shrink-0 text-[#E30613]" />
                <span className="text-sm text-gray-600">+90 212 311 50 00</span>
              </li>
              <li className="flex items-center">
                <Mail size={16} className="mr-2 flex-shrink-0 text-[#E30613]" />
                <a href="mailto:info@bilgimezun.com.tr" className="text-sm text-gray-600 hover:text-[#E30613] transition-colors">
                  info@bilgimezun.com.tr
                </a>
              </li>
            </ul>
            
            {/* Sosyal Medya */}
            <div className="mt-4">
              <h4 className="text-sm font-semibold text-[#E30613] mb-3">Sosyal Medya</h4>
              <div className="flex space-x-3">
                <a href="https://www.linkedin.com/company/istanbul-bilgi-%C3%BCniversitesi-mezunlar-derne%C4%9Fi/" target="_blank" rel="noopener noreferrer" 
                   className="text-[#E30613] hover:text-[#C00510] transition-colors">
                  <FaLinkedin size={20} />
                </a>
                <a href="https://www.youtube.com/channel/UC4-nwj9rZlGQFXRRLeVUagg" target="_blank" rel="noopener noreferrer" 
                   className="text-[#E30613] hover:text-[#C00510] transition-colors">
                  <FaYoutube size={20} />
                </a>
                <a href="https://www.instagram.com/bilgimezun/" target="_blank" rel="noopener noreferrer" 
                   className="text-[#E30613] hover:text-[#C00510] transition-colors">
                  <FaInstagram size={20} />
                </a>
                <a href="https://x.com/BilgiMezun" target="_blank" rel="noopener noreferrer" 
                   className="text-[#E30613] hover:text-[#C00510] transition-colors">
                  <FaXTwitter size={20} />
                </a>
                <a href="https://open.spotify.com/show/4c4FLo4C8spGSCORr5Gu8U" target="_blank" rel="noopener noreferrer" 
                   className="text-[#E30613] hover:text-[#C00510] transition-colors">
                  <FaSpotify size={20} />
                </a>
              </div>
            </div>
          </div>
        </div>
        
        {/* Alt Bilgi */}
        <div className="border-t border-red-200 mt-10 pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-xs sm:text-sm text-gray-500 text-center sm:text-left">
              &copy; {new Date().getFullYear()} İstanbul Bilgi Üniversitesi Mezunlar Derneği. Tüm hakları saklıdır.
            </p>
            <div className="flex flex-wrap justify-center sm:justify-end gap-4 sm:gap-6">
              <Link to="/kurumsal/gizlilik-politikasi" className="text-sm text-gray-500 hover:text-[#E30613] transition-colors">
                Gizlilik Politikası
              </Link>
              <Link to="/kurumsal/kullanim-kosullari" className="text-sm text-gray-500 hover:text-[#E30613] transition-colors">
                Kullanım Koşulları
              </Link>
              <Link to="/kurumsal/aydinlatma-metni" className="text-sm text-gray-500 hover:text-[#E30613] transition-colors">
                Aydınlatma Metni
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
