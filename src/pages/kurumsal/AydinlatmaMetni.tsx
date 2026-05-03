import React from 'react';
import { Shield, Eye, Lock, Database } from 'lucide-react';

const AydinlatmaMetni: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          Aydınlatma Metni
        </h1>
        <p className="text-gray-500 text-lg">
          Kişisel Verilerin İşlenmesi Hakkında Bilgilendirme
        </p>
      </div>

      {/* KVKK Temel Bilgiler */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 border-t-4 border-t-[#E30613]">
          <div className="flex items-center mb-2">
            <Shield className="h-6 w-6 text-[#E30613]" />
            <h3 className="ml-2 text-sm font-semibold text-gray-900">Güvenlik</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Verileriniz en yüksek güvenlik standartlarıyla korunur
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 border-t-4 border-t-green-500">
          <div className="flex items-center mb-2">
            <Eye className="h-6 w-6 text-green-600" />
            <h3 className="ml-2 text-sm font-semibold text-gray-900">Şeffaflık</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Verilerinizin nasıl kullanıldığını açık şekilde bildiririz
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 border-t-4 border-t-amber-500">
          <div className="flex items-center mb-2">
            <Lock className="h-6 w-6 text-amber-600" />
            <h3 className="ml-2 text-sm font-semibold text-gray-900">Gizlilik</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Kişisel bilgileriniz gizli tutulur ve korunur
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 border-t-4 border-t-blue-500">
          <div className="flex items-center mb-2">
            <Database className="h-6 w-6 text-blue-600" />
            <h3 className="ml-2 text-sm font-semibold text-gray-900">Kontrol</h3>
          </div>
          <p className="text-gray-600 text-xs">
            Verileriniz üzerinde tam kontrole sahipsiniz
          </p>
        </div>
      </div>

      {/* Ana İçerik */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Kişisel Verilerin İşlenmesi Hakkında Aydınlatma Metni</h2>
          
          <div className="border-l-4 border-[#E30613] pl-4 mb-6">
            <p className="text-gray-600 text-sm">
              6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, 
              <span className="text-[#E30613] font-semibold"> Bilgi Üniversitesi Mezunlar Derneği</span> olarak kişisel verilerinizin 
              işlenmesi hakkında sizi bilgilendirmek isteriz.
            </p>
          </div>

          <section className="mb-6">
            <h3 className="text-lg font-semibold text-[#E30613] mb-2">1. Veri Sorumlusu</h3>
            <p className="text-gray-600 text-sm">
              Kişisel verileriniz, Bilgi Üniversitesi Mezunlar Derneği tarafından 
              aşağıda açıklanan kapsamda işlenmektedir.
            </p>
          </section>

          <section className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">2. İşlenen Kişisel Veriler</h3>
            <ul className="space-y-1 text-gray-600 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Kimlik Bilgileri:</strong> Ad, soyad, T.C. kimlik numarası</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>İletişim Bilgileri:</strong> E-posta, telefon, adres</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Eğitim Bilgileri:</strong> Mezuniyet yılı, bölüm, not ortalaması</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Mesleki Bilgileri:</strong> İş yeri, pozisyon, deneyim</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Demografik Bilgiler:</strong> Yaş, cinsiyet</span>
              </li>
            </ul>
          </section>

          <section className="mb-6">
            <h3 className="text-lg font-semibold text-[#E30613] mb-2">3. İşleme Amaçları</h3>
            <ul className="space-y-1 text-gray-600 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-gray-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Dernek üyelik işlemlerinin yürütülmesi
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-gray-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Etkinlik ve duyuru bilgilendirmelerinin yapılması
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-gray-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Mezun ağı hizmetlerinin sunulması
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-gray-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İstatistiksel analiz ve raporlama
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-gray-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Hukuki yükümlülüklerin yerine getirilmesi
              </li>
            </ul>
          </section>

          <section className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">4. Hukuki Dayanaklar</h3>
            <ul className="space-y-1 text-gray-600 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Açık rızanız
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Sözleşmenin kurulması ve ifası
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Hukuki yükümlülüklerin yerine getirilmesi
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Meşru menfaatlerimiz
              </li>
            </ul>
          </section>

          <section className="mb-6">
            <h3 className="text-lg font-semibold text-[#E30613] mb-2">5. Veri Paylaşımı</h3>
            <div className="border-l-4 border-amber-400 pl-4">
              <p className="text-gray-600 text-sm">
                Kişisel verileriniz, yasal yükümlülükler çerçevesinde ve güvenlik 
                önlemleri alınarak, iş ortaklarımız ve hizmet sağlayıcılarımızla 
                sınırlı olarak paylaşılabilir.
              </p>
            </div>
          </section>

          <section className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">6. Haklarınız</h3>
            <p className="text-gray-600 mb-2 text-sm">KVKK kapsamında sahip olduğunuz haklar:</p>
            <ul className="space-y-1 text-gray-600 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Kişisel veri işlenip işlenmediğini öğrenme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İşlenen kişisel verileriniz hakkında bilgi talep etme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İşleme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Kişisel verilerin eksik veya yanlış işlenmiş olması halinde düzeltilmesini isteme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Kişisel verilerin silinmesini isteme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İşleme faaliyetlerine itiraz etme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Zararın giderilmesini talep etme
              </li>
            </ul>
          </section>

          <div className="bg-red-50 p-5 rounded-xl border border-red-200 mb-4">
            <h3 className="text-base font-semibold text-[#E30613] mb-2">İletişim</h3>
            <p className="text-gray-700 text-sm mb-2">
              Kişisel verilerinizle ilgili sorularınız, talepleriniz ve haklarınızı kullanmak için:
            </p>
            <p className="text-[#E30613] font-semibold text-sm">
              E-posta: info@bilgimezun.com.tr
            </p>
            <p className="text-gray-500 text-xs mt-1">
              Başvurularınız en kısa sürede değerlendirilecek ve tarafınıza dönüş yapılacaktır.
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <p className="text-gray-600 text-xs">
              <strong>Son Güncelleme:</strong> {new Date().toLocaleDateString('tr-TR')}<br/>
              Bu aydınlatma metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu ve ilgili mevzuattaki 
              değişiklikler doğrultusunda güncellenebilir. Güncel versiyonu web sitemizden takip edebilirsiniz.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AydinlatmaMetni;
