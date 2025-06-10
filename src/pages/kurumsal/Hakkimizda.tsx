import React from 'react';
import { Users, Target, Heart, Lightbulb } from 'lucide-react';

const Hakkimizda: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Hakkımızda
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Bilgi Üniversitesi Mezunlar Derneği olarak kim olduğumuz ve neyi amaçladığımız
        </p>
      </div>

      <div className="mt-12">
        {/* Misyon, Vizyon, Değerler */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Target className="h-8 w-8 text-blue-600" />
              <h3 className="ml-3 text-xl font-semibold text-gray-900">Misyonumuz</h3>
            </div>
            <p className="text-gray-600">
              Bilgi Üniversitesi mezunları arasında güçlü bir ağ oluşturarak, 
              mesleki gelişim, sosyal sorumluluk ve yaşam boyu öğrenme ilkelerini desteklemek.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Lightbulb className="h-8 w-8 text-yellow-600" />
              <h3 className="ml-3 text-xl font-semibold text-gray-900">Vizyonumuz</h3>
            </div>
            <p className="text-gray-600">
              Global düzeyde tanınan, inovatif düşünceyi destekleyen ve toplumsal değişime 
              öncülük eden bir mezun ağı olmak.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Heart className="h-8 w-8 text-red-600" />
              <h3 className="ml-3 text-xl font-semibold text-gray-900">Değerlerimiz</h3>
            </div>
            <ul className="text-gray-600 space-y-1">
              <li>• Dayanışma</li>
              <li>• İnovasyon</li>
              <li>• Sosyal Sorumluluk</li>
              <li>• Sürekli Gelişim</li>
            </ul>
          </div>
        </div>

        {/* Ana İçerik */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-6 py-8">
            <div className="max-w-4xl mx-auto prose prose-lg">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Derneğimiz Hakkında</h2>
              
              <p className="text-gray-600 mb-6">
                Bilgi Üniversitesi Mezunlar Derneği, 2003 yılında kurulan ve günümüzde 5,000'den fazla 
                aktif mezuna sahip dinamik bir topluluktur. Amacımız, mezunlarımız arasında güçlü bağlar 
                kurarak mesleki ve kişisel gelişimlerini desteklemektir.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">Ne Yapıyoruz?</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Networking Etkinlikleri</h4>
                  <p className="text-gray-600 text-sm">
                    Düzenli olarak mezunları bir araya getiren networking etkinlikleri düzenliyoruz.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Kariyer Gelişimi</h4>
                  <p className="text-gray-600 text-sm">
                    Mentorluk programları ve kariyer workshops'ları ile mesleki gelişimi destekliyoruz.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Sosyal Sorumluluk</h4>
                  <p className="text-gray-600 text-sm">
                    Toplumsal fayda sağlayan projelerde yer alıyor ve sosyal sorumluluk bilincini artırıyoruz.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">İletişim Platformu</h4>
                  <p className="text-gray-600 text-sm">
                    Digital platformlar aracılığıyla mezunlar arasında sürekli iletişimi sağlıyoruz.
                  </p>
                </div>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">Kimler Üye Olabilir?</h3>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li>Bilgi Üniversitesi lisans mezunları</li>
                <li>Bilgi Üniversitesi yüksek lisans mezunları</li>
                <li>Bilgi Üniversitesi doktora mezunları</li>
                <li>Değişim programları ile Bilgi Üniversitesi'nde eğitim görmüş öğrenciler</li>
              </ul>

              <div className="bg-blue-50 p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-blue-800 mb-3">Bize Katılın!</h3>
                <p className="text-blue-700 mb-4">
                  Bilgi Üniversitesi Mezunlar Derneği büyük ailesinin bir parçası olmak için 
                  hemen üye olabilir ve topluluk etkinliklerimize katılabilirsiniz.
                </p>
                <div className="flex items-center">
                  <Users className="h-5 w-5 text-blue-600 mr-2" />
                  <span className="text-blue-800 font-semibold">5,000+ Aktif Mezun</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hakkimizda; 