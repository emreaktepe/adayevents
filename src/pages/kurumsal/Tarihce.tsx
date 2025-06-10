import React from 'react';

const Tarihce: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Tarihçe
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Bilgi Üniversitesi Mezunlar Derneği'nin kuruluş ve gelişim hikayesi
        </p>
      </div>

      <div className="mt-12 max-w-4xl mx-auto prose prose-lg">
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-6 py-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Kuruluş Hikayemiz</h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">1996 - Başlangıç</h3>
                <p className="text-gray-600">
                  Bilgi Üniversitesi'nin kurulmasından kısa bir süre sonra, ilk mezunlarımız iş hayatına atıldılar. 
                  Bu dönemde mezunlar arasında güçlü bir bağ kurma ihtiyacı doğdu.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">2000 - İlk Adımlar</h3>
                <p className="text-gray-600">
                  2000 yılında ilk mezun grubu bir araya gelerek resmi bir dernek kurma konusunda çalışmalara başladı. 
                  Akademisyen ve mezun işbirliğiyle süreç hızlandırıldı.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">2003 - Resmi Kuruluş</h3>
                <p className="text-gray-600">
                  Bilgi Üniversitesi Mezunlar Derneği resmi olarak kuruldu. İlk yönetim kurulu oluşturularak 
                  derneğin temel yapısı ve amacı belirlendi.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">2010 - Büyüme Dönemi</h3>
                <p className="text-gray-600">
                  Mezun sayısının artmasıyla birlikte dernek faaliyetleri genişledi. İlk büyük networking etkinlikleri 
                  ve kariyer gelişim programları başlatıldı.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">2015 - Dijital Dönüşüm</h3>
                <p className="text-gray-600">
                  Dijital platformlarda varlık gösterme çalışmaları başladı. Online mezun ağı kurularak 
                  iletişim ve etkileşim artırıldı.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-gray-800 mb-3">2020-Günümüz - Modern Çağ</h3>
                <p className="text-gray-600">
                  Pandemi süreciyle birlikte tamamen dijital platforma geçiş yapıldı. Hibrit etkinlikler, 
                  online networking ve dijital kariyer programları ile mezunlara hizmet vermeye devam ediyoruz.
                </p>
              </div>
            </div>

            <div className="mt-8 bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-blue-800 mb-3">Bugün</h3>
              <p className="text-blue-700">
                Günümüzde <strong>5,000+</strong> aktif mezunumuzla, farklı sektörlerde liderlik yapan, 
                girişimcilik ruhunu yaşatan ve topluma değer katan bir ağ oluşturduk. 
                Her geçen gün büyüyen ailemizde, mezunlarımız deneyimlerini paylaşıyor, 
                yeni mezunlara mentorluk yapıyor ve birlikte daha güçlü bir gelecek inşa ediyoruz.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tarihce; 