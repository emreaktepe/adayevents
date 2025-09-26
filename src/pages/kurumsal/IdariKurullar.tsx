import React from 'react';
import { Users, Shield, Gavel } from 'lucide-react';

const IdariKurullar: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          İdari Kurullar
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Derneğimizin yönetim ve denetim organları hakkında bilgiler
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Yönetim Kurulu */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center mb-4">
            <Users className="h-8 w-8 text-blue-600" />
            <h3 className="ml-3 text-xl font-semibold text-gray-900">Yönetim Kurulu</h3>
          </div>
          <p className="text-gray-600 mb-4">
            Derneğin genel yönetiminden sorumlu olan organıdır. 6 üyeden oluşur ve 2 yıl süreyle görev yapar.
          </p>
          <ul className="text-sm text-gray-500 space-y-1">
            <li>• Başkan</li>
            <li>• Başkan Yardımcısı</li>
            <li>• Genel Sekreter</li>
            <li>• Sayman</li>
            <li>• 2 Üye</li>
          </ul>
        </div>

        {/* Denetim Kurulu */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center mb-4">
            <Shield className="h-8 w-8 text-green-600" />
            <h3 className="ml-3 text-xl font-semibold text-gray-900">Denetim Kurulu</h3>
          </div>
          <p className="text-gray-600 mb-4">
            Derneğin mali işlemlerini ve yönetim kurulu kararlarını denetleyen organıdır. 3 üyeden oluşur.
          </p>
          <ul className="text-sm text-gray-500 space-y-1">
            <li>• Başkan</li>
            <li>• 2 Üye</li>
          </ul>
        </div>

        {/* Disiplin Kurulu */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center mb-4">
            <Gavel className="h-8 w-8 text-red-600" />
            <h3 className="ml-3 text-xl font-semibold text-gray-900">Disiplin Kurulu</h3>
          </div>
          <p className="text-gray-600 mb-4">
            Dernek üyelerinin disiplin işlemleriyle ilgili kararları veren organıdır. 3 üyeden oluşur.
          </p>
          <ul className="text-sm text-gray-500 space-y-1">
            <li>• Başkan</li>
            <li>• 2 Üye</li>
          </ul>
        </div>
      </div>

      <div className="mt-12 bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Seçim ve Görev Süreleri</h2>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-gray-600 mb-6">
              Derneğimizin tüm idari kurulları, genel kurul toplantısında üyeler tarafından demokratik 
              yöntemlerle seçilir. Her kurul, kendi alanında uzman ve deneyimli üyelerden oluşur.
            </p>

            <h3 className="text-xl font-semibold text-gray-800 mb-3">Görev Süreleri</h3>
            <ul className="list-disc list-inside text-gray-600 mb-6">
              <li><strong>Yönetim Kurulu:</strong> 2 yıl</li>
              <li><strong>Denetim Kurulu:</strong> 2 yıl</li>
              <li><strong>Disiplin Kurulu:</strong> 2 yıl</li>
            </ul>

            <h3 className="text-xl font-semibold text-gray-800 mb-3">Seçim Kriterleri</h3>
            <ul className="list-disc list-inside text-gray-600 mb-6">
              <li>Bilgi Üniversitesi mezunu olmak</li>
              <li>En az 2 yıl dernek üyesi olmak</li>
              <li>Dernek tüzüğünde belirtilen niteliklere sahip olmak</li>
              <li>Adaylık başvurusu yapmak</li>
            </ul>

            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-blue-800 mb-3">Bir Sonraki Genel Kurul</h3>
              <p className="text-blue-700">
                2025 yılında yapılacak genel kurul toplantısında yeni dönem idari kurulları seçilecektir. 
                Adaylık başvuruları ve detaylı bilgiler önceden duyurulacaktır.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IdariKurullar;
