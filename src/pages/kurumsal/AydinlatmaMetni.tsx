import React from 'react';
import { Shield, Eye, Lock, Database } from 'lucide-react';

const AydinlatmaMetni: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Aydınlatma Metni
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Kişisel Verilerin İşlenmesi Hakkında Bilgilendirme
        </p>
      </div>

      <div className="mt-12">
        {/* KVKK Temel Bilgiler */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Shield className="h-8 w-8 text-blue-600" />
              <h3 className="ml-3 text-lg font-semibold text-gray-900">Güvenlik</h3>
            </div>
            <p className="text-gray-600 text-sm">
              Verileriniz en yüksek güvenlik standartlarıyla korunur
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Eye className="h-8 w-8 text-green-600" />
              <h3 className="ml-3 text-lg font-semibold text-gray-900">Şeffaflık</h3>
            </div>
            <p className="text-gray-600 text-sm">
              Verilerinizin nasıl kullanıldığını açık şekilde bildiririz
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Lock className="h-8 w-8 text-red-600" />
              <h3 className="ml-3 text-lg font-semibold text-gray-900">Gizlilik</h3>
            </div>
            <p className="text-gray-600 text-sm">
              Kişisel bilgileriniz gizli tutulur ve korunur
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Database className="h-8 w-8 text-purple-600" />
              <h3 className="ml-3 text-lg font-semibold text-gray-900">Kontrol</h3>
            </div>
            <p className="text-gray-600 text-sm">
              Verileriniz üzerinde tam kontrole sahipsiniz
            </p>
          </div>
        </div>

        {/* Ana İçerik */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-6 py-8">
            <div className="prose prose-lg max-w-none">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Kişisel Verilerin İşlenmesi Hakkında Aydınlatma Metni</h2>
              
              <p className="text-gray-600 mb-6">
                6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, 
                Bilgi Üniversitesi Mezunlar Derneği olarak kişisel verilerinizin 
                işlenmesi hakkında sizi bilgilendirmek isteriz.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">1. Veri Sorumlusu</h3>
              <p className="text-gray-600 mb-6">
                Kişisel verileriniz, Bilgi Üniversitesi Mezunlar Derneği tarafından 
                aşağıda açıklanan kapsamda işlenmektedir.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2. İşlenen Kişisel Veriler</h3>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li><strong>Kimlik Bilgileri:</strong> Ad, soyad, T.C. kimlik numarası</li>
                <li><strong>İletişim Bilgileri:</strong> E-posta, telefon, adres</li>
                <li><strong>Eğitim Bilgileri:</strong> Mezuniyet yılı, bölüm, not ortalaması</li>
                <li><strong>Mesleki Bilgileri:</strong> İş yeri, pozisyon, deneyim</li>
                <li><strong>Demografik Bilgiler:</strong> Yaş, cinsiyet</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3. İşleme Amaçları</h3>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li>Dernek üyelik işlemlerinin yürütülmesi</li>
                <li>Etkinlik ve duyuru bilgilendirmelerinin yapılması</li>
                <li>Mezun ağı hizmetlerinin sunulması</li>
                <li>İstatistiksel analiz ve raporlama</li>
                <li>Hukuki yükümlülüklerin yerine getirilmesi</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4. Hukuki Dayanaklar</h3>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li>Açık rızanız</li>
                <li>Sözleşmenin kurulması ve ifası</li>
                <li>Hukuki yükümlülüklerin yerine getirilmesi</li>
                <li>Meşru menfaatlerimiz</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5. Veri Paylaşımı</h3>
              <p className="text-gray-600 mb-6">
                Kişisel verileriniz, yasal yükümlülükler çerçevesinde ve güvenlik 
                önlemleri alınarak, iş ortaklarımız ve hizmet sağlayıcılarımızla 
                sınırlı olarak paylaşılabilir.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">6. Haklarınız</h3>
              <p className="text-gray-600 mb-4">KVKK kapsamında sahip olduğunuz haklar:</p>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li>Kişisel veri işlenip işlenmediğini öğrenme</li>
                <li>İşlenen kişisel verileriniz hakkında bilgi talep etme</li>
                <li>İşleme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme</li>
                <li>Kişisel verilerin eksik veya yanlış işlenmiş olması halinde düzeltilmesini isteme</li>
                <li>Kişisel verilerin silinmesini isteme</li>
                <li>İşleme faaliyetlerine itiraz etme</li>
                <li>Zararın giderilmesini talep etme</li>
              </ul>

              <div className="bg-blue-50 p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-blue-800 mb-3">İletişim</h3>
                <p className="text-blue-700 mb-2">
                  Kişisel verilerinizle ilgili sorularınız için:
                </p>
                <p className="text-blue-800 font-semibold">
                  E-posta: kvkk@bilgialumni.org<br/>
                  Adres: [Dernek Adresi]<br/>
                  Telefon: +90 212 XXX XX XX
                </p>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg mt-6">
                <p className="text-gray-600 text-sm">
                  <strong>Son Güncelleme:</strong> 15 Aralık 2024<br/>
                  Bu aydınlatma metni, yasal düzenlemelerdeki değişiklikler doğrultusunda güncellenebilir.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AydinlatmaMetni;
