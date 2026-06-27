import {
  Newspaper,
  Calendar,
  Store,
  Archive,
  LayoutDashboard,
  UserPlus,
  Gift,
  CreditCard,
  Sparkles,
  Users,
  Briefcase,
  MessageSquare,
  type LucideIcon,
} from 'lucide-react';

export const TECHNICAL_HANDBOOK_URL = '/docs/Bilgi-Mezun-El-Kitabi.pdf';
export const TECHNICAL_HANDBOOK_FILENAME = 'Bilgi-Mezun-El-Kitabi.pdf';

export interface HandbookStep {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
}

export interface HandbookSection {
  id: string;
  number: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  intro: string;
  bullets: string[];
  tip?: string;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  steps?: HandbookStep[];
  link?: { href: string; label: string };
}

export const handbookIntro = {
  eyebrow: 'Mezunlar Ağı Rehberi',
  title: 'Bilgi Mezun El Kitabı',
  subtitle:
    'Portalimizi keşfedin, topluluğa katılın ve mezun ayrıcalıklarınızdan en iyi şekilde yararlanın.',
  description:
    '#Bilgimezun, İstanbul Bilgi Üniversitesi mezunlarını bir araya getiren dijital evinizdir. Etkinliklere katılın, haberleri takip edin, mezun markalarından indirim kazanın, anılarınızı arşive ekleyin ve kariyer fırsatlarını keşfedin.',
};

export const handbookSections: HandbookSection[] = [
  {
    id: 'hosgeldiniz',
    number: '01',
    icon: Sparkles,
    title: '#Bilgimezun nedir?',
    subtitle: 'Mezunlar için tasarlanmış dijital topluluk platformu',
    intro:
      'Bilgi Mezunlar Derneği portalı; mezunları bir araya getiren, etkinlikler düzenleyen, kariyer fırsatları sunan ve mezun girişimlerini vitrine taşıyan canlı bir ağdır.',
    bullets: [
      'Ücretsiz kayıt — onay sonrası tüm ayrıcalıklara erişim',
      'Etkinliklere kayıt olma ve mezun buluşmalarına katılma',
      'Mezun markalarından üyelere özel indirim ve kampanyalar',
      'Üniversite anılarınızı Bilgi Arşiv\'de paylaşma',
      'İş ilanları, forum ve mezun rehberi',
    ],
    image: '/handbook/anasayfa-hero.png',
    imageAlt: 'Ana sayfa — hero alanı ve etkinlikler bölümü',
    imageCaption: 'Ana sayfa: hero slider ve aşağıdaki etkinlik kartları',
    steps: [
      {
        title: 'Ana sayfadaki haberler',
        description: 'Son duyurular ve dernek haberleri kartlar halinde listelenir.',
        image: '/handbook/anasayfa-haberler.png',
        imageAlt: 'Ana sayfa haberler bölümü',
      },
      {
        title: 'Ana sayfadaki etkinlikler',
        description: 'Yaklaşan ve geçmiş etkinlikler ana sayfada öne çıkar.',
        image: '/handbook/anasayfa-etkinlikler.png',
        imageAlt: 'Ana sayfa etkinlikler bölümü',
      },
    ],
  },
  {
    id: 'uyelik',
    number: '02',
    icon: UserPlus,
    title: 'Nasıl üye olurum?',
    subtitle: 'Kayıttan onaya kadar adım adım üyelik süreci',
    intro:
      'Üyelik birkaç dakikada başlar: önce hesap oluşturursunuz, e-postanızı doğrularsınız, ardından başvuru formunu ve belgelerinizi tamamlarsınız. Yönetici onayı sonrası tüm portal özelliklerine erişirsiniz.',
    bullets: [
      'Kayıt sayfasından e-posta ve şifre ile ücretsiz hesap oluşturun',
      'Gelen kutunuza gelen linkle e-postanızı doğrulayın',
      'Kişisel, eğitim ve isteğe bağlı iş bilgilerinizi girin',
      'Üyelik formunu dijital imzayla tamamlayın, mezuniyet belgenizi yükleyin',
      'Aidat ödemesini yapın, dekontu sisteme yükleyin ve onay bekleyin',
    ],
    image: '/handbook/kayit-01-hesap.png',
    imageAlt: 'Mezun kayıt sayfası — e-posta ve şifre',
    imageCaption: '/register → e-posta, şifre ve "Üyelik Sürecini Tanı" rehberi',
    steps: [
      {
        title: 'Kayıt başarılı — e-posta doğrulama',
        description: 'Kayıt sonrası e-posta adresinize doğrulama linki gönderilir. Spam klasörünü de kontrol edin.',
        image: '/handbook/kayit-02-basarili.png',
        imageAlt: 'Kayıt başarılı ekranı',
      },
      {
        title: 'E-posta kutunuzdaki doğrulama maili',
        description: '"E-posta Adresini Doğrula" butonuna tıklayarak hesabınızı aktive edin.',
        image: '/handbook/kayit-03-eposta.png',
        imageAlt: 'Doğrulama e-postası',
      },
      {
        title: 'Üyelik başvuru formu',
        description: 'Kişisel bilgiler, eğitim geçmişi ve isteğe bağlı iş bilgilerinizi doldurun.',
        image: '/handbook/kayit-04-basvuru-formu.png',
        imageAlt: 'Üyelik başvuru formu',
      },
      {
        title: 'Üyelik formu ve dijital imza',
        description: 'Form otomatik doldurulur; üyelik şartlarını onaylayıp dijital imzanızı ekleyin.',
        image: '/handbook/kayit-05-uye-formu.png',
        imageAlt: 'Üyelik formu otomatik doldurma ve dijital imza',
      },
      {
        title: 'Mezuniyet belgesi ve yasal onaylar',
        description: 'PDF formatında mezuniyet belgenizi yükleyin; KVKK, kullanım şartları ve gizlilik politikasını onaylayın.',
        image: '/handbook/kayit-06-belgeler.png',
        imageAlt: 'Mezuniyet belgesi yükleme ve yasal onaylar',
      },
      {
        title: 'Aidat ödemesi ve dekont',
        description: 'IBAN bilgileriyle havale yapın, dekontunuzu yükleyip "Ödemeyi Yaptım" butonuna basın.',
        image: '/handbook/kayit-07-aidat-odeme.png',
        imageAlt: 'Aidat ödeme ekranı — banka bilgileri ve dekont yükleme',
      },
      {
        title: 'Admin onayı bekleniyor',
        description: 'Başvurunuz alındı. Onay gelene kadar mezun rehberi, etkinlikler ve kariyer bölümleri kısıtlıdır; sonuç e-posta ile bildirilir.',
        image: '/handbook/kayit-08-onay-bekliyor.png',
        imageAlt: 'Onay bekliyor ekranı',
      },
    ],
    tip: 'Kayıt ekranındaki "Üyelik Sürecini Tanı" linkine tıklayarak adımları interaktif olarak da izleyebilirsiniz.',
    link: { href: '/register', label: 'Hemen üye ol' },
  },
  {
    id: 'haberler',
    number: '03',
    icon: Newspaper,
    title: 'Haberler & Duyurular',
    subtitle: 'Dernek ve üniversiteden güncel haberler',
    intro:
      'Portal üzerinden dernek duyurularını, mezun etkinliklerini ve üniversite haberlerini takip edebilirsiniz.',
    bullets: [
      'Ana sayfada son haberler öne çıkar',
      'Haberler sayfasında arama yapabilirsiniz',
      'Öne çıkan haberler büyük kart olarak gösterilir',
      'Her haberin detay sayfasında tam metin ve görseller yer alır',
    ],
    image: '/handbook/haberler-sayfa.png',
    imageAlt: 'Haberler sayfası — öne çıkan haber kartı',
    imageCaption: 'Menüden Haberler → arama ve öne çıkan haber kartları',
    link: { href: '/news', label: 'Haberleri gör' },
  },
  {
    id: 'etkinlikler',
    number: '04',
    icon: Calendar,
    title: 'Etkinlikler',
    subtitle: 'Networking, sosyal buluşmalar ve kariyer etkinlikleri',
    intro:
      'Yaklaşan etkinliklere kayıt olabilir, geçmiş etkinlikleri inceleyebilirsiniz. Bazı etkinlikler yalnızca üyelere açıktır.',
    bullets: [
      'Etkinlikler sayfasında zaman, kategori ve erişim filtreleri',
      'Öne çıkan etkinlik büyük kart olarak listelenir',
      '"Kayıt Ol" butonu ile kontenjana dahil olun',
      'Tarih, konum ve üyelik şartı her kartta görünür',
    ],
    image: '/handbook/etkinlikler-sayfa.png',
    imageAlt: 'Etkinlikler sayfası — liste ve filtreler',
    imageCaption: 'Menüden Etkinlikler → filtreler ve etkinlik listesi',
    steps: [
      {
        title: 'Etkinlik detayını açın',
        description: 'Poster, açıklama, tarih, konum ve kayıt durumunu modal pencerede inceleyin.',
        image: '/handbook/etkinlik-detay.png',
        imageAlt: 'Etkinlik detay modal penceresi',
      },
    ],
    link: { href: '/events', label: 'Etkinliklere git' },
  },
  {
    id: 'bilgili-markalar',
    number: '05',
    icon: Store,
    title: 'Bilgili Markalar',
    subtitle: 'Mezun girişimlerinin vitrini ve üyelere özel avantajlar',
    intro:
      'Bilgi mezunlarının kurduğu markalar bu vitrinde sergilenir. Üye olarak markalara özel indirim kodlarına ve kampanyalara erişirsiniz.',
    bullets: [
      'Sektöre göre filtreleyerek markaları keşfedin',
      'Günün keşfi alanında öne çıkan markayı görün',
      'Marka kartından detay sayfasına geçin',
      '"Mezunlara Özel" bölümünde indirim kodunu kopyalayın',
    ],
    image: '/handbook/bilgili-markalar-vitrin.png',
    imageAlt: 'Bilgili Markalar vitrin sayfası',
    imageCaption: 'Menüden Bilgili Markalar → vitrin ve sektör filtreleri',
    steps: [
      {
        title: 'Mezunlara özel indirim',
        description: 'Giriş yaptıktan sonra marka detayında indirim kodunu görüp kopyalayabilirsiniz.',
        image: '/handbook/marka-detay-indirim.png',
        imageAlt: 'Marka detayı — mezunlara özel indirim kodu',
      },
      {
        title: 'Marka galerisi',
        description: 'Hakkında sekmesinin yanında galeri sekmesinden marka fotoğraflarına göz atın.',
        image: '/handbook/marka-galeri.png',
        imageAlt: 'Marka detayı — galeri sekmesi',
      },
    ],
    tip: 'Kendi markanız varsa Dashboard → Markalarım bölümünden başvuru yapabilirsiniz.',
  },
  {
    id: 'bilgi-arsiv',
    number: '06',
    icon: Archive,
    title: 'Bilgi Arşiv',
    subtitle: 'Üniversite anılarınızı paylaşın, geçmişi birlikte yaşayın',
    intro:
      'Kampüs fotoğraflarınızı yükleyerek ortak hafızamıza katkıda bulunun. Onaylanan görseller arşiv vitrininde sergilenir.',
    bullets: [
      'Yıllık kaydırma, mozaik ve galeri görünümleri',
      'Mezuniyet yılı ve fakülteye göre filtreleme',
      'Profilinizden fotoğraf yükleyin; onay sonrası vitrinde görünür',
      'İsterseniz onaylanan fotoğrafı profilinizde de gösterin',
    ],
    image: '/handbook/bilgi-arsiv-vitrin.png',
    imageAlt: 'Bilgi Arşiv vitrin sayfası',
    imageCaption: 'Menüden Bilgi Arşiv → yıllık filtreler ve arşiv vitrini',
    steps: [
      {
        title: 'Profilinizden fotoğraf yükleyin',
        description: 'Dashboard → Profilim → Bilgi Arşiv sekmesinden görsellerinizi ekleyin ve onay bekleyin.',
        image: '/handbook/profil-arsiv-yukleme.png',
        imageAlt: 'Profil — Bilgi Arşiv fotoğraf yükleme ekranı',
      },
    ],
  },
  {
    id: 'mezunlar',
    number: '07',
    icon: Users,
    title: 'Mezunlar Rehberi',
    subtitle: 'Mezun ağınızı genişletin',
    intro:
      'Alumni Kütüphanesi\'nde diğer mezunları arayabilir, bölüm ve mezuniyet yılına göre filtreleyebilir, profillerini inceleyebilirsiniz.',
    bullets: [
      'İsim, şirket veya pozisyon ile arama',
      'Bölüm ve mezuniyet yılı filtreleri',
      'Profil fotoğrafı, iletişim ve kariyer bilgileri (tercihlerinize göre)',
      '"Profili Görüntüle" ile detay sayfasına geçiş',
    ],
    image: '/handbook/mezunlar-rehberi.png',
    imageAlt: 'Mezunlar — Alumni Kütüphanesi',
    imageCaption: 'Menüden Mezunlar → alumni kütüphanesi ve arama filtreleri',
    link: { href: '/alumni', label: 'Mezunları keşfet' },
  },
  {
    id: 'kariyer',
    number: '08',
    icon: Briefcase,
    title: 'Kariyer & İş İlanları',
    subtitle: 'Mezunlara özel kariyer fırsatları',
    intro:
      'Üye girişi yaptıktan ve aidatınız güncel olduktan sonra iş ilanlarına erişebilir, başvuru yapabilirsiniz.',
    bullets: [
      'İş başlığı, konum ve iş türüne göre filtreleme',
      'Öne çıkan ilanları ayrıca listeleyebilirsiniz',
      'İlan detayından başvuru veya iletişim',
      'Dashboard → İş İlanları sekmesinden de erişim',
    ],
    image: '/handbook/kariyer-is-ilanlari.png',
    imageAlt: 'Kariyer — iş ilanları sayfası',
    imageCaption: 'Menüden Kariyer → iş ilanı arama ve listeleme',
    link: { href: '/jobs', label: 'İş ilanlarına git' },
  },
  {
    id: 'forum',
    number: '09',
    icon: MessageSquare,
    title: 'Mezunlar Forumu',
    subtitle: 'Tartış, paylaş, sor',
    intro:
      'Forum bölümünde mezunlarla konular açabilir, deneyimlerinizi paylaşabilir ve sorularınıza yanıt alabilirsiniz.',
    bullets: [
      'Kategori filtreleri ile konulara göz atın',
      '"Yeni Konu Aç" ile tartışma başlatın',
      'Konu detayında yanıt yazın ve takip edin',
      'Üyelik ve güncel aidat gerektirir',
    ],
    image: '/handbook/forum.png',
    imageAlt: 'Mezunlar forumu sayfası',
    imageCaption: 'Menüden Forum → konu listesi ve yeni konu açma',
    link: { href: '/forum', label: 'Foruma git' },
  },
  {
    id: 'dashboard',
    number: '10',
    icon: LayoutDashboard,
    title: 'Dashboard & Profilim',
    subtitle: 'Kişisel alanınız — profil, belgeler, tercihler',
    intro:
      'Giriş yaptıktan sonra Dashboard üzerinden profilinizi yönetir, belgelerinizi takip eder ve gizlilik tercihlerinizi ayarlarsınız.',
    bullets: [
      'Genel Bakış: üyelik durumu, profil tamamlama ve aidat özeti',
      'Kişisel bilgiler, eğitim geçmişi ve kariyer bilgilerinizi güncelleyin',
      'Profil fotoğrafı yükleyerek mezun rehberinde görünür olun',
      'Belgeler, İş İlanları, Aidat ve Markalarım sekmelerine buradan ulaşın',
    ],
    image: '/handbook/dashboard-genel-bakis.png',
    imageAlt: 'Dashboard genel bakış ve profil düzenleme',
    imageCaption: 'Menüden Dashboard → Genel Bakış ve Profilim',
    steps: [
      {
        title: 'Gizlilik tercihlerinizi ayarlayın',
        description: 'Profilim → Tercihler sekmesinden görünürlük, iletişim ve arşiv ayarlarını yönetin.',
        image: '/handbook/tercihler.png',
        imageAlt: 'Profil — Tercihler sekmesi',
      },
    ],
    link: { href: '/dashboard', label: 'Dashboard\'a git' },
  },
  {
    id: 'aidat',
    number: '11',
    icon: CreditCard,
    title: 'Aidat & Üyelik',
    subtitle: 'Aidat durumunuzu takip edin',
    intro:
      'Üyelik aidatınızı Dashboard → Aidat sekmesinden görüntüleyebilir, ödeme geçmişinizi takip edebilirsiniz. İlk kayıt sırasında da aynı ekranda IBAN bilgileri ve dekont yükleme adımını tamamlarsınız.',
    bullets: [
      'İlk üyelik ve yıllık aidat tutarları ekranda gösterilir',
      'Ödeme durumu: ödendi, bekliyor veya gecikmiş',
      'Havale dekontunuzu başvuru sırasında veya sonrasında yükleyin',
      'Güncel aidat = Mezunlar, Kariyer ve Forum gibi bölümlere tam erişim',
    ],
    image: '/handbook/aidat.png',
    imageAlt: 'Dashboard — Aidat bilgileri ekranı',
    imageCaption: 'Dashboard → Aidat sekmesi → ödeme durumu ve geçmiş',
    tip: 'Aidatınız güncel değilse Mezunlar, Kariyer ve Forum gibi bölümlere erişiminiz kısıtlanabilir.',
  },
  {
    id: 'markalarim',
    number: '12',
    icon: Gift,
    title: 'Markanızı vitrine taşıyın',
    subtitle: 'Girişimci mezunlar için marka başvurusu',
    intro:
      'Kendi işletmeniz veya markanız varsa Bilgili Markalar vitrinine başvurabilir, mezunlara özel kampanyalar tanımlayabilirsiniz.',
    bullets: [
      'Dashboard → Markalarım → "Yeni Marka Başvurusu"',
      'Onay sonrası markanız vitrinde yayınlanır',
      'Üyelere özel indirim kodu tanımlayabilirsiniz',
      'Pop-up market gibi etkinliklere katılım da başvuru sırasında seçilebilir',
    ],
    image: '/handbook/markalarim.png',
    imageAlt: 'Dashboard — Markalarım yönetim ekranı',
    imageCaption: 'Dashboard → Markalarım → mevcut markalarınızı yönetin',
    steps: [
      {
        title: 'Marka başvuru formu',
        description: 'Marka adı, logo, kapak görseli ve hikâyenizi dört adımlı formda doldurun.',
        image: '/handbook/marka-basvuru-adim1.png',
        imageAlt: 'Marka başvurusu — marka bilgileri adımı',
      },
    ],
  },
];

export const handbookQuickTips = [
  'Profilinizi ne kadar doldurursanız, mezun ağında o kadar görünür olursunuz.',
  'Etkinlik bildirimlerini kaçırmamak için e-posta adresinizin güncel olduğundan emin olun.',
  'Bilgili Markalar\'daki indirim kodlarını kullanmadan önce geçerlilik tarihini kontrol edin.',
  'Gizlilik tercihlerinizi Dashboard → Profilim → Tercihler\'den istediğiniz zaman değiştirebilirsiniz.',
  'Sorularınız için info@bilgimezun.com.tr adresine yazabilirsiniz.',
];
