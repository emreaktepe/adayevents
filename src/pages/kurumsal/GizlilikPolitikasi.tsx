import React from 'react';
import { Shield, Eye, Lock, Database, Mail } from 'lucide-react';

const GizlilikPolitikasi: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          Gizlilik Politikası
        </h1>
        <p className="text-gray-500 text-lg">
          Kişisel Verilerinizin Korunması ve İşlenmesi
        </p>
      </div>

      {/* İlkeler */}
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
          <p className="text-sm text-gray-500 mb-6">
            <span className="text-[#E30613] font-semibold">Son Güncelleme:</span> {new Date().toLocaleDateString('tr-TR')}
          </p>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-[#E30613] mb-3">1. Giriş</h2>
            <div className="border-l-4 border-[#E30613] pl-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                <span className="text-[#E30613] font-semibold">İstanbul Bilgi Üniversitesi Mezunlar Derneği</span> olarak, üyelerimizin ve ziyaretçilerimizin 
                gizliliğini korumayı en önemli önceliklerimizden biri olarak görmekteyiz. Bu gizlilik 
                politikası, kişisel verilerinizin nasıl toplandığını, kullanıldığını, korunduğunu ve 
                haklarınızın neler olduğunu açıklamaktadır.
              </p>
            </div>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-3">2. Toplanan Bilgiler</h2>
            <p className="text-gray-700 mb-3 text-sm">Platformumuzda aşağıdaki bilgiler toplanmaktadır:</p>
            <ul className="space-y-1 text-gray-700 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Kimlik Bilgileri:</strong> Ad, soyad, TC kimlik numarası, doğum tarihi, cinsiyet</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>İletişim Bilgileri:</strong> E-posta adresi, telefon numarası</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Eğitim ve Kariyer Bilgileri:</strong> Fakülte, bölüm, mezuniyet yılı, şirket, pozisyon</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Teknik Bilgiler:</strong> IP adresi, tarayıcı bilgisi, cihaz bilgisi</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                <span><strong>Kullanım Verileri:</strong> Platform üzerindeki aktiviteler, ziyaret saatleri</span>
              </li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-[#E30613] mb-3">3. Bilgilerin Kullanım Amaçları</h2>
            <p className="text-gray-700 mb-3 text-sm">Toplanan bilgiler şu amaçlarla kullanılır:</p>
            <ul className="space-y-1 text-gray-700 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Üyelik hizmetlerinin sağlanması ve yönetimi
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İletişim ve bilgilendirme faaliyetlerinin yürütülmesi
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Platform güvenliğinin sağlanması
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Kullanıcı deneyiminin iyileştirilmesi
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İstatistiksel analiz ve raporlama
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Yasal yükümlülüklerin yerine getirilmesi
              </li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-3">4. Bilgi Paylaşımı</h2>
            <p className="text-gray-700 mb-3 text-sm">
              Kişisel bilgileriniz aşağıdaki durumlarda sınırlı olarak üçüncü taraflarla paylaşılabilir:
            </p>
            <ul className="space-y-1 text-gray-700 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-purple-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Yasal zorunluluklar gereği yetkili mercilerle
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-purple-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Hizmet sağlayıcılarımızla (sadece gerekli ölçüde)
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-purple-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Açık rızanızla diğer üyelerle (profil bilgileri)
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-purple-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                İstanbul Bilgi Üniversitesi ile (iş birliği faaliyetleri için)
              </li>
            </ul>
            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 mt-3">
              <p className="text-amber-800 text-xs font-medium">
                Bilgileriniz kesinlikle ticari amaçlarla üçüncü taraflara satılmaz veya kiralanmaz.
              </p>
            </div>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-[#E30613] mb-3">5. Veri Güvenliği</h2>
            <p className="text-gray-700 mb-3 text-sm">Kişisel verilerinizin güvenliğini sağlamak için şu önlemleri almaktayız:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                <p className="text-green-800 text-xs">✓ SSL/TLS şifrelemesi ile veri aktarımı</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                <p className="text-green-800 text-xs">✓ Güvenli veri tabanı saklama sistemleri</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                <p className="text-green-800 text-xs">✓ Erişim kontrol ve yetkilendirme mekanizmaları</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                <p className="text-green-800 text-xs">✓ Düzenli güvenlik testleri ve güncellemeleri</p>
              </div>
            </div>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-3">6. Haklarınız</h2>
            <p className="text-gray-700 mb-3 text-sm">Kişisel verilerinizle ilgili olarak aşağıdaki haklara sahipsiniz:</p>
            <ul className="space-y-1 text-gray-700 text-sm">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Verilerinize erişim ve kopyasını talep etme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Hatalı verilerin düzeltilmesini isteme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Verilerin silinmesini talep etme (unutulma hakkı)
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Veri işlemeye itiraz etme
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                Veri taşınabilirliği hakkı
              </li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-[#E30613] mb-3">7. Çerezler (Cookies)</h2>
            <div className="border-l-4 border-gray-300 pl-4">
              <p className="text-gray-700 text-sm leading-relaxed mb-2">
                Platformumuz, kullanıcı deneyimini iyileştirmek için çerezler kullanmaktadır. 
                Çerezler; oturum yönetimi, kullanıcı tercihlerinin hatırlanması, platform performansının 
                analizi ve güvenlik önlemlerinin uygulanması için kullanılır.
              </p>
              <p className="text-gray-600 text-sm">
                Tarayıcı ayarlarınızdan çerezleri yönetebilir veya silebilirsiniz. Ancak bu durumda 
                bazı platform özellikleri düzgün çalışmayabilir.
              </p>
            </div>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-3">8. Veri Saklama Süresi</h2>
            <div className="border-l-4 border-[#E30613] pl-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                Kişisel verileriniz, toplama amaçları için gerekli olduğu sürece veya yasal 
                saklama yükümlülükleri gereğince saklanır. Üyeliğiniz sona erdiğinde, yasal 
                zorunluluk olmayan veriler silinir, arşiv verileri anonimleştirilerek saklanabilir 
                ve mali kayıtlar yasal saklama süresince tutulur.
              </p>
            </div>
          </section>

          <div className="bg-red-50 p-5 rounded-xl border border-red-200">
            <div className="flex items-start">
              <Mail className="h-5 w-5 text-[#E30613] mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-[#E30613] mb-2">İletişim</h3>
                <p className="text-gray-700 mb-1 text-sm">
                  Gizlilik politikamız veya kişisel verilerinizle ilgili sorularınız için 
                  bizimle iletişime geçebilirsiniz:
                </p>
                <p className="text-[#E30613] font-semibold text-sm">
                  E-posta: info@bilgimezun.com.tr
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GizlilikPolitikasi;

