import React from 'react';
import { Download, Image, Palette } from 'lucide-react';

const DernekLogosu: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Dernek Logosu
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Bilgi Alumni kimliğimizi temsil eden logo ve kullanım kılavuzu
        </p>
      </div>

      <div className="mt-12">
        {/* Logo Gösterimi */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-8">
          <div className="px-6 py-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="h-32 w-32 rounded-full bg-primary flex items-center justify-center text-white font-bold text-4xl shadow-lg">
                BÜ
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Bilgi Alumni</h2>
            <p className="text-gray-600">Bilgi Üniversitesi Mezunlar Derneği</p>
          </div>
        </div>

        {/* Logo Bilgileri */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Palette className="h-8 w-8 text-blue-600" />
              <h3 className="ml-3 text-xl font-semibold text-gray-900">Renk Paleti</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="w-6 h-6 rounded bg-blue-600 mr-3"></div>
                <span className="text-gray-700">Ana Mavi: #2563EB</span>
              </div>
              <div className="flex items-center">
                <div className="w-6 h-6 rounded bg-gray-600 mr-3"></div>
                <span className="text-gray-700">Koyu Gri: #4B5563</span>
              </div>
              <div className="flex items-center">
                <div className="w-6 h-6 rounded bg-white border mr-3"></div>
                <span className="text-gray-700">Beyaz: #FFFFFF</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Image className="h-8 w-8 text-green-600" />
              <h3 className="ml-3 text-xl font-semibold text-gray-900">Kullanım Alanları</h3>
            </div>
            <ul className="text-gray-600 space-y-2">
              <li>• Resmi evraklar</li>
              <li>• Web sitesi</li>
              <li>• Sosyal medya</li>
              <li>• Etkinlik materyalleri</li>
              <li>• Promosyon ürünleri</li>
            </ul>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <Download className="h-8 w-8 text-purple-600" />
              <h3 className="ml-3 text-xl font-semibold text-gray-900">İndirme</h3>
            </div>
            <div className="space-y-3">
              <button className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors">
                PNG Formatı
              </button>
              <button className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition-colors">
                SVG Formatı
              </button>
              <button className="w-full bg-purple-600 text-white py-2 px-4 rounded hover:bg-purple-700 transition-colors">
                AI Formatı
              </button>
            </div>
          </div>
        </div>

        {/* Kullanım Kılavuzu */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-6 py-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Logo Kullanım Kılavuzu</h2>
            
            <div className="prose prose-lg max-w-none">
              <h3 className="text-xl font-semibold text-gray-800 mb-3">Doğru Kullanım</h3>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li>Logo her zaman orijinal orantılarında kullanılmalıdır</li>
                <li>Minimum boyut 24px yükseklik olmalıdır</li>
                <li>Logo etrafında yeterli boşluk bırakılmalıdır</li>
                <li>Belirtilen renk paletinden sapılmamalıdır</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">Yapılmaması Gerekenler</h3>
              <ul className="list-disc list-inside text-gray-600 mb-6">
                <li>Logoyu deforme etmek veya esnetmek</li>
                <li>Yetkisiz renk değişiklikleri yapmak</li>
                <li>Logo üzerine başka öğeler eklemek</li>
                <li>Logoyu düşük çözünürlükte kullanmak</li>
                <li>Logo izni olmadan ticari amaçla kullanmak</li>
              </ul>

              <div className="bg-amber-50 p-6 rounded-lg">
                <h3 className="text-xl font-semibold text-amber-800 mb-3">İzin Gereklidir</h3>
                <p className="text-amber-700">
                  Dernek logosu, ticari amaçlı kullanımlar için yazılı izin gerektirir. 
                  Kullanım izni için <strong>logo@bilgialumni.org</strong> adresine başvurabilirsiniz.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DernekLogosu;
