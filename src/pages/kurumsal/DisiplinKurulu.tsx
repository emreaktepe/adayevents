import React from 'react';
import { Mail } from 'lucide-react';

const DisiplinKurulu: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Disiplin Kurulu
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Dernek disiplin işlemlerini yürüten kurul
        </p>
      </div>

      <div className="mt-12 bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Görevleri</h2>
          <ul className="list-disc list-inside text-gray-600 space-y-2 mb-8">
            <li>Dernek üyelerinin tüzüğe aykırı davranışlarını değerlendirmek</li>
            <li>Disiplin soruşturmalarını yürütmek</li>
            <li>Uyarı, kınama, geçici üyelikten çıkarma kararları vermek</li>
            <li>Üyelik iptal önerilerini genel kurula sunmak</li>
          </ul>

          <div className="bg-red-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-red-800 mb-3">İletişim</h3>
            <p className="text-red-700 mb-4">
              Disiplin kurulu ile ilgili başvurular yazılı olarak yapılmalıdır.
            </p>
            <div className="flex items-center">
              <Mail className="h-5 w-5 text-red-600 mr-2" />
              <span className="text-red-800">disiplin@bilgialumni.org</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DisiplinKurulu;
