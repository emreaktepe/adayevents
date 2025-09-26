import React from 'react';
import { Users, Briefcase, Heart, Lightbulb } from 'lucide-react';

const Komiteler: React.FC = () => {
  const committees = [
    {
      name: 'Kariyer Geliştirme Komitesi',
      icon: Briefcase,
      color: 'blue',
      description: 'Mezunlar için kariyer fırsatları, mentoring programları ve mesleki gelişim etkinlikleri organize eder.',
      activities: ['Kariyer fuarları', 'Mentoring programları', 'Workshop\'lar', 'Networking etkinlikleri']
    },
    {
      name: 'Sosyal Sorumluluk Komitesi',
      icon: Heart,
      color: 'red',
      description: 'Toplumsal fayda sağlayan projeler geliştirir ve sosyal sorumluluk bilincini artırır.',
      activities: ['Eğitim projeleri', 'Çevre projeleri', 'Yardım kampanyaları', 'Gönüllülük faaliyetleri']
    },
    {
      name: 'İnovasyon ve Girişimcilik Komitesi',
      icon: Lightbulb,
      color: 'yellow',
      description: 'Start-up ekosistemini destekler ve girişimcilik kültürünü yaygınlaştırır.',
      activities: ['Start-up yarışmaları', 'Pitch etkinlikleri', 'Yatırımcı buluşmaları', 'İnovasyon workshopları']
    },
    {
      name: 'Etkinlik ve İletişim Komitesi',
      icon: Users,
      color: 'green',
      description: 'Dernek etkinliklerini organize eder ve iletişim stratejilerini yönetir.',
      activities: ['Mezun buluşmaları', 'Sosyal medya yönetimi', 'Halkla ilişkiler', 'Özel etkinlikler']
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', accent: 'text-blue-800' },
      red: { bg: 'bg-red-100', text: 'text-red-600', accent: 'text-red-800' },
      yellow: { bg: 'bg-yellow-100', text: 'text-yellow-600', accent: 'text-yellow-800' },
      green: { bg: 'bg-green-100', text: 'text-green-600', accent: 'text-green-800' }
    };
    return colors[color as keyof typeof colors];
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Komiteler
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Derneğimizin farklı alanlarında çalışan uzman komiteler
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {committees.map((committee, index) => {
          const colors = getColorClasses(committee.color);
          const IconComponent = committee.icon;
          
          return (
            <div key={index} className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center mb-4">
                <div className={`p-3 rounded-full ${colors.bg}`}>
                  <IconComponent className={`h-6 w-6 ${colors.text}`} />
                </div>
                <h3 className="ml-4 text-xl font-semibold text-gray-900">
                  {committee.name}
                </h3>
              </div>
              
              <p className="text-gray-600 mb-4">
                {committee.description}
              </p>

              <h4 className={`font-semibold ${colors.accent} mb-2`}>
                Başlıca Faaliyetler:
              </h4>
              <ul className="space-y-1">
                {committee.activities.map((activity, i) => (
                  <li key={i} className="text-sm text-gray-600 flex items-center">
                    <span className={`w-2 h-2 rounded-full ${colors.bg} mr-2`}></span>
                    {activity}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-12 bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Komitelere Katılım</h2>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-gray-600 mb-6">
              Dernek üyelerimiz ilgi alanlarına ve uzmanlıklarına göre komitelerde 
              gönüllü olarak yer alabilirler. Komite çalışmaları, derneğin temel 
              faaliyetlerinin yürütülmesinde önemli rol oynar.
            </p>

            <h3 className="text-xl font-semibold text-gray-800 mb-3">Nasıl Katılabilirim?</h3>
            <ul className="list-disc list-inside text-gray-600 mb-6">
              <li>Aktif dernek üyesi olmak</li>
              <li>İlgili komite başkanı ile iletişime geçmek</li>
              <li>Komite toplantılarına düzenli katılım göstermek</li>
              <li>Proje ve etkinliklerde aktif rol almak</li>
            </ul>

            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-blue-800 mb-3">İletişim</h3>
              <p className="text-blue-700">
                Komitelere katılım ve detaylı bilgi için: 
                <strong className="ml-1">komiteler@bilgialumni.org</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Komiteler;
