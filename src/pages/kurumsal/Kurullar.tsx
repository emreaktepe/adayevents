import React, { useState } from 'react';
import { Users, Circle, Briefcase } from 'lucide-react';

// Yönetim Kurulu Üyeleri
interface BoardMember {
  name: string;
  position: string;
  isSubstitute?: boolean;
}

const yonetimKuruluMembers: BoardMember[] = [
  { name: 'Tolga Bayoğlu', position: 'Başkan', isSubstitute: false },
  { name: 'Okan Peker', position: 'Başkan Yardımcısı', isSubstitute: false },
  { name: 'Deniz Karaoğuz', position: 'Genel Sekreter', isSubstitute: false },
  { name: 'Burak Alkan', position: 'Üye', isSubstitute: false },
  { name: 'Necati Aydın', position: 'Üye', isSubstitute: false },
];

const yonetimKuruluSubstitutes: BoardMember[] = [
  { name: 'Arelya Karasoy Koçaş', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Arda Sohtaoğlu', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Simru Tayfun', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Hande Çeviköz Doğru', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Can Balcı', position: 'Yedek Üye', isSubstitute: true },
];

// Denetim Kurulu Üyeleri
const denetimKuruluMembers: BoardMember[] = [
  { name: 'Selin Serda Öztürk', position: 'Başkan', isSubstitute: false },
  { name: 'Ahmet Hakan Öztürk', position: 'Başkan Yardımcısı', isSubstitute: false },
  { name: 'Zeynep Tülüce Üstündağ', position: 'Üye', isSubstitute: false },
];

const denetimKuruluSubstitutes: BoardMember[] = [
  { name: 'Cansu Aydın', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Efe Özbil', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Yağmur Ceylan', position: 'Yedek Üye', isSubstitute: true },
];

// İcra Komitesi Üyeleri
const icraKomitesiMembers: BoardMember[] = [
  { name: 'Yaprak Işıklar', position: 'Başkan', isSubstitute: false },
  { name: 'Melisa Kavsak', position: 'Başkan Yardımcısı', isSubstitute: false },
  { name: 'Okan Taşğın', position: 'Başkan Yardımcısı', isSubstitute: false },
  { name: 'Zeynep Koçoğlu', position: 'Genel Sekreter', isSubstitute: false },
  { name: 'Emre Aktepe', position: 'Üye', isSubstitute: false },
];

const icraKomitesiSubstitutes: BoardMember[] = [
  { name: 'Begüm Ersun', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Mert Bülbülkaya', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Beste Yalçınkaya', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Dilara Tuncel', position: 'Yedek Üye', isSubstitute: true },
  { name: 'Hazal Aliç', position: 'Yedek Üye', isSubstitute: true },
];

type TabType = 'yonetim' | 'denetim' | 'komiteler';

const Kurullar: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('yonetim');

  const tabs = [
    { id: 'yonetim' as TabType, label: 'Yönetim Kurulu', icon: Users },
    { id: 'denetim' as TabType, label: 'Denetim Kurulu', icon: Circle },
    { id: 'komiteler' as TabType, label: 'Komiteler', icon: Briefcase },
  ];

  const renderMemberCard = (member: BoardMember, isAsil: boolean, index: number) => (
    <div 
      key={index} 
      className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden border-t-4 ${
        isAsil ? 'border-t-[#E30613]' : 'border-t-gray-300'
      }`}
    >
      <div className="p-6">
        <div className={`flex items-center justify-center ${isAsil ? 'w-16 h-16' : 'w-14 h-14'} mx-auto mb-4 ${
          isAsil ? 'bg-[#E30613]' : 'bg-gray-400'
        } rounded-full ${isAsil ? 'shadow-md' : ''}`}>
          <span className={`${isAsil ? 'text-lg' : 'text-base'} font-bold text-white`}>
            {member.name.split(' ').map(n => n[0]).join('')}
          </span>
        </div>
        
        <div className="text-center">
          <h3 className={`${isAsil ? 'text-base font-bold' : 'text-sm font-semibold'} text-gray-900 mb-1`}>
            {member.name}
          </h3>
          <p className={`${isAsil ? 'text-[#E30613] font-semibold' : 'text-gray-500 font-medium'} text-xs ${isAsil ? 'uppercase tracking-wide' : ''}`}>
            {member.position}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          Kurullar
        </h1>
        <p className="text-gray-500 text-lg">
          Derneğimizin yönetim ve denetim organları
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-5 py-3 rounded-xl font-medium text-sm transition-all ${
                activeTab === tab.id
                  ? 'bg-[#E30613] text-white shadow-lg'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-[#E30613] hover:text-[#E30613]'
              }`}
            >
              <Icon className="w-5 h-5 mr-2" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== YÖNETİM KURULU TAB ==================== */}
      {activeTab === 'yonetim' && (
        <div className="space-y-8">
          {/* Açıklama */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="border-l-4 border-[#E30613] mx-6 my-6 pl-6">
              <p className="text-gray-600 leading-relaxed">
                Yönetim Kurulumuz, derneğimizin stratejik yönünü belirlemek, faaliyetleri koordine etmek 
                ve üyelerimize en iyi hizmeti sunmak için aktif olarak görev yapmaktadır. 
                Kurulumuz <span className="text-[#E30613] font-semibold">5 asil</span> ve <span className="text-[#E30613] font-semibold">5 yedek üye</span> olmak üzere toplam 10 üyeden oluşmaktadır.
              </p>
            </div>
          </div>

          {/* Asil Üyeler */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Users className="h-6 w-6 text-[#E30613] mr-2" />
              Asil Üyeler
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {yonetimKuruluMembers.map((member, index) => renderMemberCard(member, true, index))}
            </div>
          </div>

          {/* Yedek Üyeler */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Users className="h-6 w-6 text-gray-500 mr-2" />
              Yedek Üyeler
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {yonetimKuruluSubstitutes.map((member, index) => renderMemberCard(member, false, index))}
            </div>
          </div>

          {/* Görev ve Sorumluluklar */}
          <div className="bg-red-50 rounded-2xl p-6 border border-red-100">
            <h3 className="text-lg font-semibold text-[#E30613] mb-4">Görev ve Sorumluluklar</h3>
            <div className="text-gray-700 space-y-2">
              <p className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                <span>Derneğin stratejik plan ve politikalarını belirlemek</span>
              </p>
              <p className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                <span>Yıllık faaliyet programlarını hazırlamak ve uygulamak</span>
              </p>
              <p className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                <span>Bütçeyi hazırlamak ve mali işlemleri yönetmek</span>
              </p>
              <p className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                <span>Üyelik başvurularını değerlendirmek</span>
              </p>
              <p className="flex items-start">
                <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                <span>Genel kurula hesap vermek ve rapor sunmak</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DENETİM KURULU TAB ==================== */}
      {activeTab === 'denetim' && (
        <div className="space-y-8">
          {/* Görev ve Sorumluluklar */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Görev ve Sorumluluklar</h2>
              <div className="border-l-4 border-[#E30613] pl-6 mb-4">
                <p className="text-gray-600 leading-relaxed">
                  Denetim Kurulumuz, derneğimizin mali ve idari faaliyetlerinin şeffaf ve düzenli bir şekilde 
                  yürütülmesini sağlamak amacıyla görev yapmaktadır. Kurulumuz <span className="text-[#E30613] font-semibold">3 asil</span> ve
                  <span className="text-[#E30613] font-semibold"> 3 yedek üye</span> olmak üzere toplam 6 üyeden oluşmaktadır.
                </p>
              </div>
              <ul className="list-none space-y-2 text-gray-700">
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Derneğin mali durumunu ve hesaplarını düzenli olarak denetlemek</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Yıllık faaliyet raporlarını ve mali tabloları incelemek</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Bütçe ve kesin hesap önerilerini değerlendirmek</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Genel kurula denetim raporu sunmak</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Mali konularda yönetim kuruluna önerilerde bulunmak</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Asil Üyeler */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Circle className="h-5 w-5 text-[#E30613] mr-2" />
              Asil Üyeler
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {denetimKuruluMembers.map((member, index) => renderMemberCard(member, true, index))}
            </div>
          </div>

          {/* Yedek Üyeler */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Circle className="h-5 w-5 text-gray-400 mr-2" />
              Yedek Üyeler
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {denetimKuruluSubstitutes.map((member, index) => renderMemberCard(member, false, index))}
            </div>
          </div>

          {/* Denetim Süreci */}
          <div className="bg-red-50 rounded-2xl p-6 border border-red-100">
            <h3 className="text-lg font-semibold text-[#E30613] mb-3">Denetim Süreci</h3>
            <p className="text-gray-700 leading-relaxed">
              Denetim Kurulumuz, yılda en az iki kez olmak üzere düzenli denetimler gerçekleştirir. 
              Tüm denetim sonuçları raporlanarak genel kurula sunulur ve üyelerimizin bilgisine açılır. 
              Bu şekilde derneğimizin şeffaf ve hesap verebilir bir yönetim anlayışıyla yönetilmesi sağlanmaktadır.
            </p>
          </div>
        </div>
      )}

      {/* ==================== KOMİTELER TAB ==================== */}
      {activeTab === 'komiteler' && (
        <div className="space-y-8">
          {/* İcra Komitesi Açıklama */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <Briefcase className="h-7 w-7 text-[#E30613] mr-3" />
                <h2 className="text-2xl font-bold text-gray-900">İcra Komitesi</h2>
              </div>
              <div className="border-l-4 border-[#E30613] pl-6 mb-4">
                <p className="text-gray-600 leading-relaxed">
                  İcra Komitesi, derneğimizin oluşturduğu tüm komiteleri koordine etmek ve yönetmek ile görevlidir. 
                  Stratejik planlama, karar alma süreçlerinin iyileştirilmesi ve komiteler arası iş birliğinin 
                  sağlanması konularında aktif rol oynamaktadır.
                </p>
              </div>
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <h3 className="font-semibold text-[#E30613] mb-3">Temel Sorumluluklar:</h3>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-start">
                    <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Tüm komitelerin faaliyetlerini koordine etmek</span>
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Komiteler arası iletişimi ve iş birliğini güçlendirmek</span>
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Yönetim kuruluna düzenli raporlama yapmak</span>
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-2 h-2 bg-[#E30613] rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Stratejik hedeflerin belirlenmesine katkı sağlamak</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Asil Üyeler */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Users className="h-6 w-6 text-[#E30613] mr-2" />
              İcra Komitesi - Asil Üyeler
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {icraKomitesiMembers.map((member, index) => renderMemberCard(member, true, index))}
            </div>
          </div>

          {/* Yedek Üyeler */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Users className="h-6 w-6 text-gray-500 mr-2" />
              İcra Komitesi - Yedek Üyeler
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {icraKomitesiSubstitutes.map((member, index) => renderMemberCard(member, false, index))}
            </div>
          </div>

          {/* Komitelere Katılım */}
          <div className="bg-[#E30613] rounded-2xl p-8 text-white shadow-lg">
            <h3 className="text-xl font-bold mb-3">Komitelere Katılım</h3>
            <p className="text-red-100 leading-relaxed mb-4 text-sm">
              Dernek üyelerimiz, ilgi alanlarına ve uzmanlıklarına göre komitelerde gönüllü olarak 
              yer alabilirler. Komite çalışmaları, derneğin temel faaliyetlerinin yürütülmesinde 
              önemli rol oynar ve üyelerimize katkıda bulunma fırsatı sunar.
            </p>
            <div className="bg-white bg-opacity-15 rounded-xl p-4 backdrop-blur-sm">
              <h4 className="font-semibold text-white mb-2 text-sm">Nasıl Katılabilirim?</h4>
              <ul className="space-y-1 text-red-50 text-sm">
                <li>• Aktif dernek üyesi olmak</li>
                <li>• İlgili komite başkanı ile iletişime geçmek</li>
                <li>• Komite toplantılarına düzenli katılım göstermek</li>
                <li>• Proje ve etkinliklerde aktif rol almak</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Kurullar;
