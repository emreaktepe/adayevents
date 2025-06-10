import React from 'react';
import { Mail, Phone, Linkedin } from 'lucide-react';

interface BoardMember {
  name: string;
  position: string;
  profession: string;
  graduationYear: string;
  department: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  image?: string;
}

const boardMembers: BoardMember[] = [
  {
    name: 'Ahmet Mehmet SOYSAL',
    position: 'Başkan',
    profession: 'CEO, TechVenture',
    graduationYear: '1999',
    department: 'Bilgisayar Mühendisliği',
    email: 'ahmet.soysal@email.com',
    linkedin: 'https://linkedin.com/in/ahmetsoysal'
  },
  {
    name: 'Ayşe KARAMAN',
    position: 'Başkan Yardımcısı',
    profession: 'Pazarlama Direktörü, GlobalCorp',
    graduationYear: '2001',
    department: 'İşletme',
    email: 'ayse.karaman@email.com',
    linkedin: 'https://linkedin.com/in/aysekaraman'
  },
  {
    name: 'Mehmet ÖZKAN',
    position: 'Genel Sekreter',
    profession: 'Hukuk Müşaviri',
    graduationYear: '2000',
    department: 'Hukuk',
    email: 'mehmet.ozkan@email.com'
  },
  {
    name: 'Elif YILMAZ',
    position: 'Sayman',
    profession: 'Mali Müşavir',
    graduationYear: '2002',
    department: 'İktisat',
    email: 'elif.yilmaz@email.com'
  },
  {
    name: 'Can TÜRK',
    position: 'Üye',
    profession: 'Kreatif Direktör, DesignStudio',
    graduationYear: '2003',
    department: 'Grafik Tasarım',
    email: 'can.turk@email.com'
  },
  {
    name: 'Zeynep KAYA',
    position: 'Üye',
    profession: 'İnsan Kaynakları Direktörü',
    graduationYear: '2001',
    department: 'Psikoloji',
    email: 'zeynep.kaya@email.com'
  }
];

const YonetimKurulu: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Yönetim Kurulu
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Derneğimizi yöneten deneyimli ve vizyoner yönetim kurulu üyelerimiz
        </p>
      </div>

      <div className="mt-12">
        <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-8">
          <div className="px-6 py-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Görev Süresi</h2>
            <p className="text-gray-600">
              Mevcut yönetim kurulu <strong>2023-2025</strong> döneminde görev yapmaktadır. 
              Yönetim kurulu üyeleri, genel kurul tarafından 2 yıl süreyle seçilir.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {boardMembers.map((member, index) => (
            <div key={index} className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-center w-20 h-20 mx-auto mb-4 bg-gray-200 rounded-full">
                  <span className="text-xl font-bold text-gray-600">
                    {member.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </span>
                </div>
                
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {member.name}
                  </h3>
                  <p className="text-blue-600 font-medium mb-2">
                    {member.position}
                  </p>
                  <p className="text-gray-600 text-sm mb-2">
                    {member.profession}
                  </p>
                  <div className="text-xs text-gray-500 mb-4">
                    <p>{member.department}</p>
                    <p>Mezuniyet: {member.graduationYear}</p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-center space-x-3">
                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        className="text-gray-400 hover:text-gray-600"
                        title="E-posta"
                      >
                        <Mail className="h-5 w-5" />
                      </a>
                    )}
                    {member.phone && (
                      <a
                        href={`tel:${member.phone}`}
                        className="text-gray-400 hover:text-gray-600"
                        title="Telefon"
                      >
                        <Phone className="h-5 w-5" />
                      </a>
                    )}
                    {member.linkedin && (
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-400 hover:text-blue-600"
                        title="LinkedIn"
                      >
                        <Linkedin className="h-5 w-5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-blue-50 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-blue-800 mb-3">İletişim</h3>
          <p className="text-blue-700 mb-4">
            Yönetim kurulu ile ilgili sorularınız için genel sekreterlik ile iletişime geçebilirsiniz.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6">
            <div className="flex items-center">
              <Mail className="h-5 w-5 text-blue-600 mr-2" />
              <span className="text-blue-800">yonetim@bilgialumni.org</span>
            </div>
            <div className="flex items-center">
              <Phone className="h-5 w-5 text-blue-600 mr-2" />
              <span className="text-blue-800">+90 212 XXX XX XX</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default YonetimKurulu; 