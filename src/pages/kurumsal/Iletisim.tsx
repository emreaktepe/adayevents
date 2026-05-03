import React from 'react';
import { Mail, MessageSquare, HelpCircle, Globe, Clock } from 'lucide-react';
import { FaLinkedin, FaYoutube, FaInstagram, FaSpotify } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';

const Iletisim: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          İletişim
        </h1>
        <p className="text-gray-500 text-lg">
          Bizimle iletişime geçin, sorularınızı iletin
        </p>
      </div>

      {/* Ana İletişim Bilgisi */}
      <div className="bg-[#E30613] rounded-2xl shadow-lg p-8 mb-8 text-white">
        <div className="flex items-center justify-center mb-4">
          <Mail className="h-12 w-12" />
        </div>
        <h2 className="text-2xl font-bold text-center mb-3">E-posta İletişim</h2>
        <p className="text-red-100 text-center text-sm mb-4 leading-relaxed">
          Derneğimiz ile iletişim için aşağıdaki e-posta adresini kullanabilirsiniz:
        </p>
        <div className="bg-white bg-opacity-15 backdrop-blur-sm rounded-xl p-4 text-center">
          <a 
            href="mailto:info@bilgimezun.com.tr" 
            className="text-xl font-bold text-white hover:text-red-200 transition-colors"
          >
            info@bilgimezun.com.tr
          </a>
        </div>
        <p className="text-red-100 text-center mt-3 text-xs">
          E-postalarınız en kısa sürede değerlendirilecek ve tarafınıza dönüş yapılacaktır.
        </p>
      </div>

      {/* Telefon İle İletişim Yok Uyarısı */}
      <div className="bg-amber-50 border-l-4 border-amber-400 p-5 mb-8 rounded-r-xl">
        <div className="flex items-start">
          <HelpCircle className="h-5 w-5 text-amber-600 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-amber-900 mb-1">Telefon İletişimi Hakkında</h3>
            <p className="text-amber-800 text-sm leading-relaxed">
              Derneğimiz ile <strong>telefon aracılığıyla iletişim bulunmamaktadır</strong>. 
              Tüm iletişim ve talepler e-posta yoluyla gerçekleştirilmektedir.
            </p>
          </div>
        </div>
      </div>

      {/* Online İletişim Talebi */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="bg-[#E30613] px-6 py-4">
          <h2 className="text-lg font-bold text-white flex items-center">
            <Globe className="h-5 w-5 mr-2" />
            Siteye Üye Olarak İletişim Talebinde Bulunun
          </h2>
        </div>
        <div className="p-6">
          <p className="text-gray-700 text-sm leading-relaxed mb-4">
            Derneğimiz ile daha detaylı iletişim kurmak, önerilerinizi iletmek veya özel konularda 
            görüşmek için platformumuza üye olarak iletişim talebinizi bırakabilirsiniz.
          </p>
          
          <div className="bg-red-50 border border-red-100 rounded-xl p-5">
            <h3 className="text-base font-semibold text-[#E30613] mb-3">Nasıl İletişim Talebinde Bulunabilirsiniz?</h3>
            <ol className="space-y-2">
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 bg-[#E30613] text-white font-bold rounded-full mr-3 flex-shrink-0 text-xs">1</span>
                <span className="text-gray-700 text-sm pt-0.5">Sitemize üye olun veya giriş yapın</span>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 bg-[#E30613] text-white font-bold rounded-full mr-3 flex-shrink-0 text-xs">2</span>
                <span className="text-gray-700 text-sm pt-0.5">İletişim formu üzerinden talebinizi iletin</span>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 bg-[#E30613] text-white font-bold rounded-full mr-3 flex-shrink-0 text-xs">3</span>
                <span className="text-gray-700 text-sm pt-0.5">Yönetim kurulumuz tarafından değerlendirilerek size dönüş yapılacaktır</span>
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* İletişim Konuları */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 border-t-4 border-t-[#E30613]">
          <div className="flex items-center mb-3">
            <MessageSquare className="h-6 w-6 text-[#E30613] mr-2" />
            <h3 className="text-base font-semibold text-gray-900">Genel Sorular</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Dernek faaliyetleri, etkinlikler ve genel bilgiler hakkında sorularınız için
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 border-t-4 border-t-green-500">
          <div className="flex items-center mb-3">
            <Mail className="h-6 w-6 text-green-600 mr-2" />
            <h3 className="text-base font-semibold text-gray-900">Üyelik İşlemleri</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Üyelik başvurusu, yenileme ve üyelik ile ilgili tüm süreçler için
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 border-t-4 border-t-blue-500">
          <div className="flex items-center mb-3">
            <HelpCircle className="h-6 w-6 text-blue-600 mr-2" />
            <h3 className="text-base font-semibold text-gray-900">Teknik Destek</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Platform kullanımı, hesap sorunları ve teknik problemler için
          </p>
        </div>
      </div>

      {/* Yanıt Süresi */}
      <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 mb-8">
        <div className="flex items-center mb-2">
          <Clock className="h-5 w-5 text-gray-600 mr-2" />
          <h3 className="text-base font-semibold text-gray-900">Yanıt Süresi</h3>
        </div>
        <p className="text-gray-700 text-sm leading-relaxed">
          E-posta ile gönderilen talepler <span className="text-[#E30613] font-semibold">en geç 3 iş günü içerisinde</span> değerlendirilerek 
          cevaplanmaktadır. Yoğun dönemlerde yanıt süresi uzayabilir, anlayışınız için teşekkür ederiz.
        </p>
      </div>

      {/* Bizi Takip Edin */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <h3 className="text-xl font-bold text-gray-900 mb-2">Bizi Takip Edin</h3>
        <p className="text-gray-500 text-sm mb-6">
          Derneğimizin güncel haberlerini ve etkinliklerini takip etmek için sosyal medya kanallarımızı ziyaret edebilirsiniz.
        </p>
        <div className="flex justify-center gap-6">
          <a href="https://www.linkedin.com/company/istanbul-bilgi-%C3%BCniversitesi-mezunlar-derne%C4%9Fi/" target="_blank" rel="noopener noreferrer" 
             className="flex flex-col items-center text-gray-400 hover:text-[#0077B5] transition-colors">
            <FaLinkedin className="h-8 w-8 mb-1" />
            <span className="text-xs">Linkedin</span>
          </a>
          <a href="https://www.youtube.com/channel/UC4-nwj9rZlGQFXRRLeVUagg" target="_blank" rel="noopener noreferrer"
             className="flex flex-col items-center text-gray-400 hover:text-[#FF0000] transition-colors">
            <FaYoutube className="h-8 w-8 mb-1" />
            <span className="text-xs">YouTube</span>
          </a>
          <a href="https://www.instagram.com/bilgimezun/" target="_blank" rel="noopener noreferrer"
             className="flex flex-col items-center text-gray-400 hover:text-[#E4405F] transition-colors">
            <FaInstagram className="h-8 w-8 mb-1" />
            <span className="text-xs">Instagram</span>
          </a>
          <a href="https://x.com/BilgiMezun" target="_blank" rel="noopener noreferrer"
             className="flex flex-col items-center text-gray-400 hover:text-black transition-colors">
            <FaXTwitter className="h-8 w-8 mb-1" />
            <span className="text-xs">X (Twitter)</span>
          </a>
          <a href="https://open.spotify.com/show/4c4FLo4C8spGSCORr5Gu8U" target="_blank" rel="noopener noreferrer"
             className="flex flex-col items-center text-gray-400 hover:text-[#1DB954] transition-colors">
            <FaSpotify className="h-8 w-8 mb-1" />
            <span className="text-xs">Spotify</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default Iletisim;

