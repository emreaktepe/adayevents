import React from 'react';
import { Mail, Phone } from 'lucide-react';

const DenetimKurulu: React.FC = () => {
  const members = [
    {
      name: 'Dr. Fatma ÖZDEMIR',
      position: 'Başkan',
      profession: 'Mali Müşavir',
      graduationYear: '1998',
      department: 'İktisat'
    },
    {
      name: 'Murat AKIN',
      position: 'Üye',
      profession: 'Muhasebe Müdürü',
      graduationYear: '2000',
      department: 'İşletme'
    },
    {
      name: 'Selin KOÇAK',
      position: 'Üye',
      profession: 'İç Denetim Uzmanı',
      graduationYear: '2002',
      department: 'Ekonomi'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Denetim Kurulu
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Derneğimizin mali işlemlerini denetleyen kurul üyeleri
        </p>
      </div>

      <div className="mt-12">
        <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-8">
          <div className="px-6 py-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Görevleri</h2>
            <ul className="list-disc list-inside text-gray-600 space-y-2">
              <li>Derneğin mali durumunu denetlemek</li>
              <li>Yıllık faaliyet raporlarını incelemek</li>
              <li>Bütçe ve kesin hesap önerilerini değerlendirmek</li>
              <li>Genel kurula denetim raporu sunmak</li>
              <li>Mali konularda yönetim kuruluna önerilerde bulunmak</li>
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {members.map((member, index) => (
            <div key={index} className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-center w-20 h-20 mx-auto mb-4 bg-green-100 rounded-full">
                <span className="text-xl font-bold text-green-600">
                  {member.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </span>
              </div>
              
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {member.name}
                </h3>
                <p className="text-green-600 font-medium mb-2">
                  {member.position}
                </p>
                <p className="text-gray-600 text-sm mb-2">
                  {member.profession}
                </p>
                <div className="text-xs text-gray-500">
                  <p>{member.department}</p>
                  <p>Mezuniyet: {member.graduationYear}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-green-50 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-green-800 mb-3">İletişim</h3>
          <p className="text-green-700 mb-4">
            Denetim kurulu ile ilgili sorularınız için aşağıdaki iletişim bilgilerini kullanabilirsiniz.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6">
            <div className="flex items-center">
              <Mail className="h-5 w-5 text-green-600 mr-2" />
              <span className="text-green-800">denetim@bilgialumni.org</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DenetimKurulu;
