import React from 'react';
import { Users, Target, Lightbulb } from 'lucide-react';
import { FaLinkedin, FaYoutube, FaInstagram, FaSpotify } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';

// Bilgi Alumni kırmızı renk paleti
const BILGI_RED = '#E30613';

const Hakkimizda: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Logo Header */}
      <div className="flex justify-center mb-12">
        <img 
          src="/logolar/yataybeyaz.jpeg" 
          alt="İstanbul Bilgi Üniversitesi Mezunlar Derneği" 
          className="w-full max-w-2xl h-auto object-contain"
        />
      </div>

      {/* Title */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          Hakkımızda
        </h1>
        <p className="text-gray-500 text-lg">
          Bilgi Üniversitesi Mezunlar Derneği olarak kim olduğumuz ve<br />neyi amaçladığımız
        </p>
      </div>

      {/* Ana İçerik */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-8 overflow-hidden">
        <div className="border-l-4 border-[#E30613] mx-6 my-8 pl-6">
          <p className="text-gray-700 mb-4 leading-relaxed">
            <span className="text-[#E30613] font-semibold">Bilgi Üniversitesi Mezunlar Derneği</span>, mezunlarımız arasında güçlü bir bağ oluşturmak 
            ve camianın sosyal ve mesleki ağını güçlendirmek amacıyla <span className="text-[#E30613] font-semibold">2009 yılının Aralık ayında</span> kurulmuştur.
          </p>
          
          <p className="text-gray-600 mb-4 leading-relaxed">
            Derneğimizin organizasyon yapısı, 5 asil ve 5 yedek üyeden oluşan <span className="text-[#E30613] font-semibold">Yönetim Kurulu</span> ve 3 asil ve 3 yedek 
            üyeden oluşan <span className="text-[#E30613] font-semibold">Denetleme Kurulu</span> tarafından yönetilmektedir. Kurullarımızın yanı sıra, faaliyetlerimize 
            gönüllü olarak katkı sağlayan üyelerimiz ve destekçilerimizle birlikte güçlü bir topluluk oluşturmaktayız.
          </p>

          <p className="text-gray-600 leading-relaxed">
            Yaklaşık <span className="text-[#E30613] font-semibold">500 aktif üyemiz</span> ile sürekli büyüyen ve gelişen dinamik bir yapıya sahibiz. 
            Çağın gereksinimlerini takip eden vizyoner yaklaşımımızla, aramıza katılan her mezunumuzla 
            birlikte daha güçlü ve etkili bir camia haline gelmekteyiz.
          </p>
        </div>
      </div>

      {/* Vizyon ve Misyon */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-8 p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Vizyon ve Misyonumuz</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Vizyon */}
          <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl border border-amber-200 p-6">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mr-3">
                <Lightbulb className="h-5 w-5 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Vizyon</h3>
            </div>
            <p className="text-gray-700 leading-relaxed text-sm">
              Tüm mezunlarımızın aktif katılımı ile oluşan, toplumda fark yaratan ve örnek gösterilen 
              güçlü bir mezunlar cemiyeti olmak.
            </p>
          </div>

          {/* Misyon */}
          <div className="bg-gradient-to-br from-red-50 to-rose-50 rounded-xl border border-red-200 p-6">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mr-3">
                <Target className="h-5 w-5 text-[#E30613]" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Misyon</h3>
            </div>
            <p className="text-gray-700 leading-relaxed text-sm">
              BilgiMezun kimliğini ve kültürünü geliştirerek, sürdürülebilir ve özerk bir yapıya sahip, 
              kendi ayakları üzerinde duran bir mezunlar derneği olmak.
            </p>
          </div>
        </div>

        {/* Amaçlarımız */}
        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Amaçlarımız</h3>
          <ul className="space-y-3 text-gray-700">
            <li className="flex items-start">
              <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Mezunlarımız arasında güçlü bir iletişim ve dayanışma ağı oluşturmak</span>
            </li>
            <li className="flex items-start">
              <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Mesleki gelişim ve kariyer fırsatlarına katkı sağlamak</span>
            </li>
            <li className="flex items-start">
              <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Üniversite ile mezunlar arasında köprü görevi üstlenmek</span>
            </li>
            <li className="flex items-start">
              <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Sosyal sorumluluk projelerine öncülük etmek</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Büyük Bir Aileyiz */}
      <div className="bg-[#E30613] rounded-2xl p-8 text-center shadow-lg mb-8">
        <div className="flex items-center justify-center mb-4">
          <Users className="h-14 w-14 text-white" />
        </div>
        <h3 className="text-2xl font-bold text-white mb-2">Büyük Bir Aileyiz</h3>
        <p className="text-white text-lg mb-1">
          Yaklaşık <span className="font-bold text-2xl">500</span> aktif üyemizle
        </p>
        <p className="text-red-100 text-sm">
          Her geçen gün büyüyen, gelişen ve güçlenen bir topluluk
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

export default Hakkimizda;
