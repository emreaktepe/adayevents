import React from 'react';
import { FileText, CheckCircle, XCircle, AlertTriangle, Mail, CreditCard } from 'lucide-react';
import DuesTariffInfo from '../../components/dues/DuesTariffInfo';

const KullanimKosullari: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          Kullanım Koşulları
        </h1>
        <p className="text-gray-500 text-lg">
          Bilgi Mezunlar Derneği Üyelik ve Platform Kullanım Şartları
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6">
          <p className="text-sm text-gray-500 mb-6">
            <span className="text-[#E30613] font-semibold">Son Güncelleme:</span> {new Date().toLocaleDateString('tr-TR')}
          </p>

          {/* 1. Genel Hükümler */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <FileText className="h-6 w-6 text-[#E30613] mr-2" />
              1. Genel Hükümler
            </h2>
            <div className="border-l-4 border-[#E30613] pl-4">
              <p className="text-gray-700 leading-relaxed text-sm">
                İşbu kullanım şartları, <span className="text-[#E30613] font-semibold">İstanbul Bilgi Üniversitesi Mezunlar Derneği</span>'ne ("Dernek") 
                üye olmak isteyen adaylar ile Dernek arasındaki ilişkiyi düzenlemektedir. 
                Başvuru formunu doldurarak ve platformumuzu kullanarak bu şartları kabul etmiş sayılırsınız.
              </p>
            </div>
          </section>

          {/* 2. Üyelik Koşulları */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">2. Üyelik Koşulları</h2>
            <div className="bg-green-50 p-5 rounded-xl border border-green-200">
              <h3 className="text-base font-semibold text-green-800 mb-3 flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                Üye Olabilmek İçin Gerekli Koşullar:
              </h3>
              <ul className="space-y-2 text-green-700 text-sm">
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-600 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>İstanbul Bilgi Üniversitesi'nden mezun olmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-600 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Dernek ana sözleşmesini ve tüzüğünü kabul etmek</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-600 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Üyelik başvuru formunu eksiksiz ve doğru bilgilerle doldurmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-600 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Gerekli belgeleri (mezuniyet belgesi, üyelik formu) sunmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-600 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>En az bir dernek üyesinin referansını sunmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-600 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>18 yaşını doldurmuş olmak</span>
                </li>
              </ul>
            </div>
          </section>

          {/* 3. Üyelik Başvuru Süreci */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-[#E30613] mb-4">3. Üyelik Başvuru Süreci</h2>
            <p className="text-gray-700 mb-4 text-sm">Üyelik başvurunuz aşağıdaki aşamalardan geçecektir:</p>
            <div className="space-y-2">
              {[
                'Online başvuru formunun doldurulması',
                'Gerekli belgelerin yüklenmesi',
                'Referans kontrolü',
                'Yönetim kurulu tarafından değerlendirilme',
                'Onay veya red kararının bildirilmesi'
              ].map((step, index) => (
                <div key={index} className="flex items-center bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center justify-center w-7 h-7 bg-[#E30613] text-white font-bold rounded-full mr-3 flex-shrink-0 text-sm">
                    {index + 1}
                  </div>
                  <span className="text-gray-700 text-sm">{step}</span>
                </div>
              ))}
            </div>
            <p className="text-gray-600 mt-4 text-sm leading-relaxed border-l-4 border-[#E30613] pl-4">
              Yönetim kurulu, başvurunuzu değerlendirme sürecinde ek bilgi ve belge talep edebilir. 
              Başvurunuzun reddedilmesi halinde, ret gerekçesi tarafınıza bildirilecektir.
            </p>
          </section>

          {/* 4. Üye Hakları ve Sorumlulukları */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">4. Üye Hakları ve Sorumlulukları</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 p-5 rounded-xl border border-blue-200">
                <h3 className="text-base font-semibold text-blue-800 mb-3 flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Üye Hakları
                </h3>
                <ul className="space-y-1 text-blue-700 text-sm">
                  <li>• Dernek faaliyetlerine katılma</li>
                  <li>• Genel kurulda oy kullanma</li>
                  <li>• Yönetime seçilme ve seçme</li>
                  <li>• Dernek hizmetlerinden faydalanma</li>
                  <li>• Mezunlar ağına erişim</li>
                  <li>• Etkinlik ve kariyer fırsatlarından haberdar olma</li>
                </ul>
              </div>

              <div className="bg-amber-50 p-5 rounded-xl border border-amber-200">
                <h3 className="text-base font-semibold text-amber-800 mb-3 flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  Üye Sorumlulukları
                </h3>
                <ul className="space-y-1 text-amber-700 text-sm">
                  <li>• Dernek tüzüğüne uymak</li>
                  <li>• Yıllık üyelik aidatını zamanında ödemek</li>
                  <li>• Doğru ve güncel bilgiler sağlamak</li>
                  <li>• Derneğin itibarına zarar vermemek</li>
                  <li>• Diğer üyelere saygılı davranmak</li>
                  <li>• Platform kullanım kurallarına uymak</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 5. Aidat bilgilendirmesi */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <CreditCard className="h-6 w-6 text-[#E30613] mr-2" />
              5. Aidat Bilgilendirmesi
            </h2>
            <p className="text-gray-700 text-sm mb-3">
              Güncel ödeme tutarları ve ilk üyelik / yıllık aidat ayrımı aşağıdadır.
            </p>
            <DuesTariffInfo variant="card" className="mb-0 rounded-xl border-indigo-100" />
          </section>

          {/* 6. Platform Kullanım Kuralları */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-[#E30613] mb-4">6. Platform Kullanım Kuralları</h2>
            <div className="bg-red-50 p-5 rounded-xl border border-red-200">
              <h3 className="text-base font-semibold text-[#E30613] mb-3 flex items-center">
                <XCircle className="h-5 w-5 mr-2" />
                Kesinlikle Yasak Olan Davranışlar:
              </h3>
              <ul className="space-y-2 text-gray-700 text-sm">
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Yanıltıcı, sahte veya yanlış bilgi paylaşmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Ticari amaçlı spam yapmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Başkalarının kişisel bilgilerini izinsiz paylaşmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Hakaret, küfür veya ayrımcı içerik paylaşmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Telif haklarını ihlal etmek</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span>Platform güvenliğini tehlikeye atacak eylemler</span>
                </li>
              </ul>
            </div>
          </section>

          {/* 7. Üyeliğin Sona Ermesi */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">7. Üyeliğin Sona Ermesi</h2>
            <p className="text-gray-700 mb-3 text-sm">Üyelik aşağıdaki durumlarda sona erer:</p>
            <div className="space-y-2 text-gray-700">
              {[
                'Üyenin yazılı istifa dilekçesi vermesi',
                'Üyenin vefat etmesi',
                'Aidatını art arda iki yıl ödememesi',
                'Dernek tüzüğüne aykırı davranışlarda bulunması',
                'Yönetim kurulu kararı ile üyeliğin sonlandırılması'
              ].map((item, index) => (
                <div key={index} className="flex items-start bg-gray-50 p-3 rounded-lg">
                  <span className="inline-block w-2 h-2 bg-gray-500 rounded-full mt-1.5 mr-3 flex-shrink-0"></span>
                  <span className="text-sm">{item}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 8-10. Diğer Bölümler */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-[#E30613] mb-4">8. Sorumluluk Sınırlaması</h2>
            <div className="border-l-4 border-[#E30613] pl-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                Dernek, platform üzerinden paylaşılan içeriklerin doğruluğundan sorumlu değildir. 
                Üyeler arası iletişim ve etkileşimlerden kaynaklanan sorunlar üyelerin kendi 
                sorumluluğundadır. Dernek, teknik aksaklıklar veya kesintilerden sorumlu tutulamaz.
              </p>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">9. Değişiklik Hakkı</h2>
            <div className="border-l-4 border-gray-300 pl-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                Dernek, bu kullanım şartlarını önceden haber vermek kaydıyla değiştirme hakkını saklı tutar. 
                Değişiklikler platform üzerinden duyurulacak ve üyelere bildirilecektir. Değişikliklerin 
                yürürlüğe girmesinden sonra platformu kullanmaya devam etmeniz, yeni şartları kabul 
                ettiğiniz anlamına gelir.
              </p>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-[#E30613] mb-4">10. Uyuşmazlıkların Çözümü</h2>
            <div className="border-l-4 border-[#E30613] pl-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                İşbu kullanım şartlarından doğabilecek uyuşmazlıklarda <span className="text-[#E30613] font-semibold">Türk hukuku</span> uygulanır. 
                Uyuşmazlıkların çözümünde <span className="text-[#E30613] font-semibold">İstanbul Mahkemeleri ve İcra Daireleri</span> yetkilidir.
              </p>
            </div>
          </section>

          {/* İletişim */}
          <div className="bg-red-50 p-5 rounded-xl border border-red-200 mb-4">
            <div className="flex items-start">
              <Mail className="h-5 w-5 text-[#E30613] mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-[#E30613] mb-2">İletişim</h3>
                <p className="text-gray-700 mb-1 text-sm">
                  Kullanım koşulları hakkında sorularınız için bizimle iletişime geçebilirsiniz:
                </p>
                <p className="text-[#E30613] font-semibold text-sm">
                  E-posta: info@bilgimezun.com.tr
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <p className="text-xs text-gray-600">
              <strong className="text-gray-900">Önemli Not:</strong> Bu kullanım şartlarını okuduğunuzu, 
              anladığınızı ve kabul ettiğinizi beyan edersiniz. Platform kullanımınız bu şartlara 
              uygun olduğunuz anlamına gelir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KullanimKosullari;

