import React from 'react';
import { DuesService } from '../../services/duesService';

export const KVKKText = () => (
  <div className="space-y-4">
    <h3 className="text-lg font-semibold text-gray-900">Kişisel Verilerin Korunması ve İşlenmesi Aydınlatma Metni</h3>
    
    <p className="text-sm text-gray-600">
      <strong>Son Güncelleme:</strong> {new Date().toLocaleDateString('tr-TR')}
    </p>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">1. Veri Sorumlusu</h4>
      <p>
        6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, kişisel verileriniz; 
        veri sorumlusu sıfatıyla <strong>İstanbul Bilgi Üniversitesi Mezunlar Derneği</strong> 
        tarafından aşağıda açıklanan kapsamda işlenebilecektir.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">2. Kişisel Verilerin İşlenme Amacı</h4>
      <p>Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Dernek üyelik başvurunuzun değerlendirilmesi</li>
        <li>Üyelik kaydınızın oluşturulması ve yönetilmesi</li>
        <li>Mezunlar arası iletişim ve networking faaliyetlerinin yürütülmesi</li>
        <li>Etkinlik, duyuru ve haber paylaşımlarının yapılması</li>
        <li>İstatistiksel analiz ve raporlama çalışmalarının gerçekleştirilmesi</li>
        <li>Yasal yükümlülüklerin yerine getirilmesi</li>
        <li>Kariyer ve iş fırsatları hakkında bilgilendirme yapılması</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">3. İşlenen Kişisel Veriler</h4>
      <p>Aşağıdaki kişisel verileriniz işlenecektir:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li><strong>Kimlik Bilgileri:</strong> Ad, soyad, TC kimlik numarası, doğum tarihi, cinsiyet</li>
        <li><strong>İletişim Bilgileri:</strong> Telefon numarası, e-posta adresi</li>
        <li><strong>Eğitim Bilgileri:</strong> Fakülte, bölüm, mezuniyet yılı, derece</li>
        <li><strong>Mesleki Bilgiler:</strong> Şirket, iş ünvanı (isteğe bağlı)</li>
        <li><strong>Belge ve Dökümanlar:</strong> Üyelik formu, mezuniyet belgesi</li>
        <li><strong>Referans Bilgileri:</strong> Referans üye bilgileri</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">4. Kişisel Verilerin Aktarımı</h4>
      <p>
        Kişisel verileriniz, yukarıda belirtilen amaçların gerçekleştirilmesi doğrultusunda, 
        KVKK'nın 8. ve 9. maddelerinde belirtilen kişisel veri işleme şartları ve amaçları 
        dahilinde; dernek üyeleri, hizmet sağlayıcılar ve yasal yükümlülükler çerçevesinde 
        yetkili kamu kurum ve kuruluşları ile paylaşılabilecektir.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">5. Veri Toplama Yöntemi ve Hukuki Sebebi</h4>
      <p>
        Kişisel verileriniz, üyelik başvuru formu aracılığıyla elektronik ortamda toplanmakta ve 
        KVKK'nın 5. maddesinde belirtilen "açık rızanız" ile "bir sözleşmenin kurulması veya 
        ifasıyla doğrudan doğruya ilgili olması" hukuki sebeplerine dayanılarak işlenmektedir.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">6. Kişisel Veri Sahibinin KVKK Kapsamındaki Hakları</h4>
      <p>KVKK'nın 11. maddesi uyarınca, kişisel veri sahipleri olarak aşağıdaki haklara sahipsiniz:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
        <li>Kişisel verileriniz işlenmişse buna ilişkin bilgi talep etme</li>
        <li>Kişisel verilerinizin işlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme</li>
        <li>Yurt içinde veya yurt dışında kişisel verilerinizin aktarıldığı üçüncü kişileri bilme</li>
        <li>Kişisel verilerinizin eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme</li>
        <li>KVKK'nın 7. maddesinde öngörülen şartlar çerçevesinde kişisel verilerinizin silinmesini veya yok edilmesini isteme</li>
        <li>Düzeltme, silme veya yok edilme taleplerinin aktarıldığı üçüncü kişilere bildirilmesini isteme</li>
        <li>İşlenen verilerin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme</li>
        <li>Kişisel verilerinizin kanuna aykırı olarak işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">7. Başvuru Yöntemi</h4>
      <p>
        Yukarıda belirtilen haklarınızı kullanmak için, kimliğinizi tespit edici gerekli bilgiler 
        ile kullanmak istediğiniz hakkınıza yönelik açıklamalarınızı içeren talebinizi, 
        <strong> info@bilgimezun.com.tr</strong> e-posta adresine veya dernek adresine 
        yazılı olarak iletebilirsiniz.
      </p>
    </section>

    <section className="space-y-2 bg-blue-50 p-4 rounded-lg">
      <p className="text-sm">
        <strong>Önemli Not:</strong> Bu aydınlatma metnini okuduğunuzu ve anladığınızı, 
        kişisel verilerinizin yukarıda belirtilen kapsamda işlenmesine açık rızanızın 
        bulunduğunu kabul ve beyan edersiniz.
      </p>
    </section>
  </div>
);

export const TermsAndConditionsText = () => (
  <div className="space-y-4">
    <h3 className="text-lg font-semibold text-gray-900">Üyelik Kullanım Şartları</h3>
    
    <p className="text-sm text-gray-600">
      <strong>Son Güncelleme:</strong> {new Date().toLocaleDateString('tr-TR')}
    </p>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">1. Genel Hükümler</h4>
      <p>
        İşbu kullanım şartları, İstanbul Bilgi Üniversitesi Mezunlar Derneği'ne ("Dernek") 
        üye olmak isteyen adaylar ile Dernek arasındaki ilişkiyi düzenlemektedir. 
        Başvuru formunu doldurarak bu şartları kabul etmiş sayılırsınız.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">2. Üyelik Koşulları</h4>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>İstanbul Bilgi Üniversitesi'nden mezun olmak</li>
        <li>Dernek ana sözleşmesini ve tüzüğünü kabul etmek</li>
        <li>Üyelik başvuru formunu eksiksiz ve doğru bilgilerle doldurmak</li>
        <li>Gerekli belgeleri (mezuniyet belgesi, üyelik formu) sunmak</li>
        <li>En az bir dernek üyesinin referansını sunmak</li>
        <li>18 yaşını doldurmuş olmak</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">3. Üyelik Başvuru Süreci</h4>
      <p>Üyelik başvurunuz aşağıdaki aşamalardan geçecektir:</p>
      <ol className="list-decimal list-inside space-y-1 ml-4">
        <li>Online başvuru formunun doldurulması</li>
        <li>Gerekli belgelerin yüklenmesi</li>
        <li>Referans kontrolü</li>
        <li>Yönetim kurulu tarafından değerlendirilme</li>
        <li>Onay veya red kararının bildirilmesi</li>
      </ol>
      <p className="mt-2">
        Yönetim kurulu, başvurunuzu değerlendirme sürecinde ek bilgi ve belge talep edebilir. 
        Başvurunuzun reddedilmesi halinde, ret gerekçesi tarafınıza bildirilecektir.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">4. Üye Hakları</h4>
      <p>Dernek üyeleri aşağıdaki haklara sahiptir:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Dernek faaliyetlerine katılma hakkı</li>
        <li>Genel kurul toplantılarında oy kullanma hakkı</li>
        <li>Dernek yönetimine seçilme ve seçme hakkı</li>
        <li>Dernek hizmetlerinden faydalanma hakkı</li>
        <li>Mezunlar ağına erişim hakkı</li>
        <li>Etkinlik ve kariyer fırsatlarından haberdar olma hakkı</li>
        <li>Dernek platformunu kullanma hakkı</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">5. Üye Sorumlulukları</h4>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Dernek ana sözleşmesi ve tüzüğüne uymak</li>
        <li>Yıllık üyelik aidatını zamanında ödemek</li>
        <li>Doğru ve güncel bilgiler sağlamak</li>
        <li>Derneğin itibarına zarar verecek davranışlardan kaçınmak</li>
        <li>Diğer üyelere saygılı davranmak</li>
        <li>Platform kullanım kurallarına uymak</li>
        <li>Paylaşılan bilgilerin gizliliğine saygı göstermek</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">6. Üyelik Aidatı</h4>
      <p>
        Yıllık üyelik aidatı yönetim kurulu tarafından belirlenir ve genel kurul tarafından onaylanır. 
        Aidat miktarı ve ödeme koşulları üyelere yazılı olarak bildirilir. Aidatını ödemeyenlerin 
        üyelikleri askıya alınabilir veya sonlandırılabilir.
      </p>
      <p className="text-sm text-gray-700 mt-2 border-l-4 border-blue-200 pl-3 py-2 bg-blue-50/60 rounded">
        <strong>Güncel bilgilendirme:</strong> İlk Üyelik Aidatı :{' '}
        {DuesService.getInitialMembershipFee().toLocaleString('tr-TR')} TL — Yıllık Aidat :{' '}
        {DuesService.getAnnualMembershipDues().toLocaleString('tr-TR')} TL.
        <span className="block mt-1 italic text-gray-600">
          *{DuesService.getAidatTarifesiFootnote()}
        </span>
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">7. Platform Kullanım Kuralları</h4>
      <p>Dernek platformunu kullanırken aşağıdaki kurallara uyulması zorunludur:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Yanıltıcı, sahte veya yanlış bilgi paylaşmamak</li>
        <li>Ticari amaçlı spam yapmamak</li>
        <li>Başkalarının kişisel bilgilerini izinsiz paylaşmamak</li>
        <li>Hakaret, küfür veya ayrımcı içerik paylaşmamak</li>
        <li>Telif haklarına saygı göstermek</li>
        <li>Platform güvenliğini tehlikeye atacak eylemlerden kaçınmak</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">8. Üyeliğin Sona Ermesi</h4>
      <p>Üyelik aşağıdaki durumlarda sona erer:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Üyenin yazılı istifa dilekçesi vermesi</li>
        <li>Üyenin vefat etmesi</li>
        <li>Aidatını art arda iki yıl ödememesi</li>
        <li>Dernek tüzüğüne aykırı davranışlarda bulunması</li>
        <li>Yönetim kurulu kararı ile üyeliğin sonlandırılması</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">9. Sorumluluk Sınırlaması</h4>
      <p>
        Dernek, platform üzerinden paylaşılan içeriklerin doğruluğundan sorumlu değildir. 
        Üyeler arası iletişim ve etkileşimlerden kaynaklanan sorunlar üyelerin kendi 
        sorumluluğundadır. Dernek, teknik aksaklıklar veya kesintilerden sorumlu tutulamaz.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">10. Değişiklik Hakkı</h4>
      <p>
        Dernek, bu kullanım şartlarını önceden haber vermek kaydıyla değiştirme hakkını saklı tutar. 
        Değişiklikler platform üzerinden duyurulacak ve üyelere bildirilecektir.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">11. Uyuşmazlıkların Çözümü</h4>
      <p>
        İşbu kullanım şartlarından doğabilecek uyuşmazlıklarda Türk hukuku uygulanır. 
        Uyuşmazlıkların çözümünde İstanbul Mahkemeleri ve İcra Daireleri yetkilidir.
      </p>
    </section>

    <section className="space-y-2 bg-blue-50 p-4 rounded-lg">
      <p className="text-sm">
        <strong>Önemli Not:</strong> Bu kullanım şartlarını okuduğunuzu, anladığınızı ve 
        kabul ettiğinizi beyan edersiniz.
      </p>
    </section>
  </div>
);

export const PrivacyPolicyText = () => (
  <div className="space-y-4">
    <h3 className="text-lg font-semibold text-gray-900">Gizlilik Politikası</h3>
    
    <p className="text-sm text-gray-600">
      <strong>Son Güncelleme:</strong> {new Date().toLocaleDateString('tr-TR')}
    </p>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">1. Giriş</h4>
      <p>
        İstanbul Bilgi Üniversitesi Mezunlar Derneği olarak, üyelerimizin ve ziyaretçilerimizin 
        gizliliğini korumayı en önemli önceliklerimizden biri olarak görmekteyiz. Bu gizlilik 
        politikası, kişisel verilerinizin nasıl toplandığını, kullanıldığını ve korunduğunu açıklamaktadır.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">2. Toplanan Bilgiler</h4>
      <p>Platformumuzda aşağıdaki bilgiler toplanmaktadır:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li><strong>Kimlik Bilgileri:</strong> Ad, soyad, TC kimlik numarası, doğum tarihi, cinsiyet</li>
        <li><strong>İletişim Bilgileri:</strong> E-posta adresi, telefon numarası</li>
        <li><strong>Eğitim ve Kariyer Bilgileri:</strong> Fakülte, bölüm, mezuniyet yılı, şirket, pozisyon</li>
        <li><strong>Teknik Bilgiler:</strong> IP adresi, tarayıcı bilgisi, cihaz bilgisi</li>
        <li><strong>Kullanım Verileri:</strong> Platform üzerindeki aktiviteler, ziyaret saatleri</li>
        <li><strong>Çerezler (Cookies):</strong> Oturum ve tercih bilgileri</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">3. Bilgilerin Kullanım Amaçları</h4>
      <p>Toplanan bilgiler şu amaçlarla kullanılır:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Üyelik hizmetlerinin sağlanması ve yönetimi</li>
        <li>İletişim ve bilgilendirme faaliyetlerinin yürütülmesi</li>
        <li>Platform güvenliğinin sağlanması</li>
        <li>Kullanıcı deneyiminin iyileştirilmesi</li>
        <li>İstatistiksel analiz ve raporlama</li>
        <li>Yasal yükümlülüklerin yerine getirilmesi</li>
        <li>Etkinlik organizasyonu ve davet gönderimi</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">4. Bilgi Paylaşımı</h4>
      <p>Kişisel bilgileriniz aşağıdaki durumlarda üçüncü taraflarla paylaşılabilir:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Yasal zorunluluklar gereği yetkili mercilerle</li>
        <li>Hizmet sağlayıcılarımızla (sadece gerekli ölçüde)</li>
        <li>Açık rızanızla diğer üyelerle (profil bilgileri)</li>
        <li>İstanbul Bilgi Üniversitesi ile (iş birliği faaliyetleri için)</li>
      </ul>
      <p className="mt-2">
        Bilgileriniz kesinlikle ticari amaçlarla üçüncü taraflara satılmaz veya kiralanmaz.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">5. Veri Güvenliği</h4>
      <p>Kişisel verilerinizin güvenliğini sağlamak için aşağıdaki önlemleri almaktayız:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>SSL/TLS şifrelemesi ile veri aktarımı</li>
        <li>Güvenli veri tabanı saklama sistemleri</li>
        <li>Erişim kontrol ve yetkilendirme mekanizmaları</li>
        <li>Düzenli güvenlik testleri ve güncellemeleri</li>
        <li>Personel eğitimleri ve gizlilik protokolleri</li>
        <li>Yedekleme ve kurtarma prosedürleri</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">6. Çerezler (Cookies)</h4>
      <p>
        Platformumuz, kullanıcı deneyimini iyileştirmek için çerezler kullanmaktadır. 
        Çerezler aşağıdaki amaçlarla kullanılır:
      </p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Oturum yönetimi ve kimlik doğrulama</li>
        <li>Kullanıcı tercihlerinin hatırlanması</li>
        <li>Platform performansının analizi</li>
        <li>Güvenlik önlemlerinin uygulanması</li>
      </ul>
      <p className="mt-2">
        Tarayıcı ayarlarınızdan çerezleri yönetebilir veya silebilirsiniz. 
        Ancak bu durumda bazı platform özellikleri düzgün çalışmayabilir.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">7. Veri Saklama Süresi</h4>
      <p>
        Kişisel verileriniz, toplama amaçları için gerekli olduğu sürece veya yasal 
        saklama yükümlülükleri gereğince saklanır. Üyeliğiniz sona erdiğinde:
      </p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Yasal zorunluluk olmayan veriler silinir</li>
        <li>Arşiv verileri anonimleştirilerek saklanabilir</li>
        <li>Mali kayıtlar yasal saklama süresince tutulur</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">8. Haklarınız</h4>
      <p>Kişisel verilerinizle ilgili olarak aşağıdaki haklara sahipsiniz:</p>
      <ul className="list-disc list-inside space-y-1 ml-4">
        <li>Verilerinize erişim ve kopyasını talep etme</li>
        <li>Hatalı verilerin düzeltilmesini isteme</li>
        <li>Verilerin silinmesini talep etme (unutulma hakkı)</li>
        <li>Veri işlemeye itiraz etme</li>
        <li>Veri taşınabilirliği hakkı</li>
        <li>Otomatik karar alma süreçlerine itiraz etme</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">9. Çocukların Gizliliği</h4>
      <p>
        Platformumuz 18 yaş altı bireylere yönelik değildir. Bilerek 18 yaş altındaki 
        bireylerden kişisel bilgi toplamayız. Eğer 18 yaşından küçük bir kullanıcının 
        kaydolduğunu tespit edersek, hesabı derhal kapatacağız.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">10. Politika Değişiklikleri</h4>
      <p>
        Bu gizlilik politikası zaman zaman güncellenebilir. Önemli değişiklikler 
        yapıldığında, platform üzerinden ve e-posta yoluyla bilgilendirileceksiniz. 
        Güncel politikayı düzenli olarak kontrol etmenizi öneririz.
      </p>
    </section>

    <section className="space-y-2">
      <h4 className="font-semibold text-gray-900">11. İletişim</h4>
      <p>
        Gizlilik politikamız veya kişisel verilerinizle ilgili sorularınız için 
        bizimle iletişime geçebilirsiniz:
      </p>
      <div className="ml-4 space-y-1">
        <p><strong>E-posta:</strong> info@bilgimezun.com.tr</p>
        <p><strong>Telefon:</strong> +90 (212) XXX XX XX</p>
        <p><strong>Adres:</strong> İstanbul Bilgi Üniversitesi Mezunlar Derneği, İstanbul</p>
      </div>
    </section>

    <section className="space-y-2 bg-blue-50 p-4 rounded-lg">
      <p className="text-sm">
        <strong>Önemli Not:</strong> Bu gizlilik politikasını okuduğunuzu, anladığınızı ve 
        kabul ettiğinizi beyan edersiniz. Platform kullanımınız bu politikaya uygun olduğunuz 
        anlamına gelir.
      </p>
    </section>
  </div>
);


