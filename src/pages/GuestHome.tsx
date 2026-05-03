import React from 'react';
import { Link } from 'react-router-dom';

const GuestHome: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              İstanbul Bilgi Üniversitesi
              <br />
              <span className="text-blue-200">Mezunlar Derneği</span>
            </h1>
            <p className="text-xl text-blue-100 mb-8 max-w-3xl mx-auto">
              Mezunlar arasında iletişim ve dayanışmayı güçlendiren, 
              kariyer fırsatları sunan ve yaşam boyu öğrenmeyi destekleyen platform.
            </p>
            <div className="space-x-4">
              <Link
                to="/register"
                className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors inline-block"
              >
                Üye Ol
              </Link>
              <Link
                to="/login"
                className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors inline-block"
              >
                Giriş Yap
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Neler Sunuyoruz?
          </h2>
          <p className="text-lg text-gray-600">
            Mezunlarımız için özel olarak tasarlanmış hizmetler
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              👥
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Mezun Ağı
            </h3>
            <p className="text-gray-600">
              Binlerce mezunla iletişim kurun, deneyimlerini paylaşın ve yeni bağlantılar oluşturun.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              💼
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Kariyer Fırsatları
            </h3>
            <p className="text-gray-600">
              İş ilanları, kariyer danışmanlığı ve profesyonel gelişim imkanları.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
              📅
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Etkinlikler
            </h3>
            <p className="text-gray-600">
              Networking etkinlikleri, seminerler ve sosyal aktivitelere katılın.
            </p>
          </div>
        </div>
      </div>

      {/* About Section */}
      <div className="bg-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Dernek Hakkında
              </h2>
              <p className="text-lg text-gray-700 mb-4">
                İstanbul Bilgi Üniversitesi Mezunlar Derneği, 2020 yılında kurulmuş 
                olup mezunlar arasında güçlü bir bağ oluşturmayı hedeflemektedir.
              </p>
              <p className="text-gray-600 mb-6">
                Derneğimiz, mezunlarımızın kişisel ve profesyonel gelişimlerini 
                desteklemek, kariyer fırsatları sunmak ve yaşam boyu öğrenmeyi 
                teşvik etmek amacıyla faaliyet göstermektedir.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">500+</div>
                  <div className="text-sm text-gray-600">Aktif Üye</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">50+</div>
                  <div className="text-sm text-gray-600">Etkinlik</div>
                </div>
              </div>
            </div>
            <div className="bg-white p-8 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                İletişim Bilgileri
              </h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <span className="w-5 h-5 mr-3">📍</span>
                  <span className="text-gray-700">
                    Eski Silahtarağa Elektrik Santralı, Kazım Karabekir Cad. No: 2/13, 34060 Eyüpsultan, İstanbul
                  </span>
                </div>
                <div className="flex items-center">
                  <span className="w-5 h-5 mr-3">📞</span>
                  <span className="text-gray-700">+90 212 311 50 00</span>
                </div>
                <div className="flex items-center">
                  <span className="w-5 h-5 mr-3">✉️</span>
                  <a href="mailto:info@bilgimezun.com.tr" className="text-gray-700 hover:text-[#E30613]">info@bilgimezun.com.tr</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* News Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Son Haberler
          </h2>
          <p className="text-lg text-gray-600">
            Dernek ve üniversite haberleri
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="h-48 bg-gradient-to-r from-blue-500 to-blue-600"></div>
            <div className="p-6">
              <div className="text-sm text-blue-600 mb-2">15 Aralık 2024</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                2024 Mezuniyet Töreni
              </h3>
              <p className="text-gray-600">
                Bu yıl mezun olan öğrencilerimizin töreni 20 Aralık'ta gerçekleşecek.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="h-48 bg-gradient-to-r from-green-500 to-green-600"></div>
            <div className="p-6">
              <div className="text-sm text-green-600 mb-2">10 Aralık 2024</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Kariyer Günleri 2024
              </h3>
              <p className="text-gray-600">
                Sektör profesyonelleri ile buluşma fırsatı sunan etkinlik serisi.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="h-48 bg-gradient-to-r from-purple-500 to-purple-600"></div>
            <div className="p-6">
              <div className="text-sm text-purple-600 mb-2">5 Aralık 2024</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Yeni Kampüs Açılışı
              </h3>
              <p className="text-gray-600">
                Üniversitemizin yeni kampüsü törenle hizmete açıldı.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Mezunlar Topluluğuna Katılın
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Güçlü bir network oluşturun ve kariyer fırsatlarından yararlanın
          </p>
          <Link
            to="/register"
            className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors inline-block"
          >
            Hemen Üye Ol
          </Link>
        </div>
      </div>
    </div>
  );
};

export default GuestHome;
