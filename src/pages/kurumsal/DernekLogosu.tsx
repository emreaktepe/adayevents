import React from 'react';
import { Download } from 'lucide-react';

interface LogoItem {
  name: string;
  displayName: string;
  orientation: 'Dikey' | 'Yatay' | 'Kare';
  variant: 'Standart' | '1600×900' | 'Kare';
  bgColor?: string;
}

const DernekLogosu: React.FC = () => {
  const logos: LogoItem[] = [
    { name: 'logobeyaz.jpeg', displayName: 'Logo Beyaz', orientation: 'Dikey', variant: 'Standart' },
    { name: 'logobeyaz2.jpeg', displayName: 'Logo Beyaz 2', orientation: 'Dikey', variant: 'Standart' },
    { name: 'logobeyaz3.jpeg', displayName: 'Logo Beyaz 3', orientation: 'Dikey', variant: 'Standart' },
    { name: 'logokare.jpeg', displayName: 'Logo Kare', orientation: 'Kare', variant: 'Kare' },
    { name: 'logokırmızı.jpeg', displayName: 'Logo Kırmızı', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-[#E30613]' },
    { name: 'logokırmızı2.jpeg', displayName: 'Logo Kırmızı 2', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-[#E30613]' },
    { name: 'logokırmızı3.jpeg', displayName: 'Logo Kırmızı 3', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-[#E30613]' },
    { name: 'logokırmızı4.jpeg', displayName: 'Logo Kırmızı 4', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-[#E30613]' },
    { name: 'logokırmızıyatay.jpeg', displayName: 'Logo Kırmızı Yatay', orientation: 'Yatay', variant: 'Standart', bgColor: 'bg-[#E30613]' },
    { name: 'logosiyah.jpeg', displayName: 'Logo Siyah', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-black' },
    { name: 'logosiyah2.jpeg', displayName: 'Logo Siyah 2', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-black' },
    { name: 'logosiyah3.jpeg', displayName: 'Logo Siyah 3', orientation: 'Dikey', variant: 'Standart', bgColor: 'bg-black' },
    { name: 'yatay.jpeg', displayName: 'Logo Yatay', orientation: 'Yatay', variant: 'Standart' },
    { name: 'yatay1600x900.jpeg', displayName: 'Logo Yatay HD', orientation: 'Yatay', variant: '1600×900' },
    { name: 'yatay1600x900kırmızı.jpeg', displayName: 'Logo Yatay HD Kırmızı', orientation: 'Yatay', variant: '1600×900', bgColor: 'bg-[#E30613]' },
    { name: 'yataybeyaz.jpeg', displayName: 'Logo Yatay Beyaz', orientation: 'Yatay', variant: 'Standart' },
    { name: 'yataybeyaz1921x1081.jpeg', displayName: 'Logo Yatay Beyaz HD', orientation: 'Yatay', variant: '1600×900' },
    { name: 'yataykırmızı.jpeg', displayName: 'Logo Yatay Kırmızı', orientation: 'Yatay', variant: 'Standart', bgColor: 'bg-[#E30613]' },
  ];

  const handleDownload = (fileName: string) => {
    const link = document.createElement('a');
    link.href = `/logolar/${fileName}`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          Dernek Logoları
        </h1>
        <p className="text-gray-500 text-lg">
          Bilgi Mezunlar Derneği kimliğimizi temsil eden logolar ve kullanım kılavuzu
        </p>
      </div>

      {/* Logo Galerisi */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Logo Galerisi</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {logos.map((logo, index) => (
            <div key={index} className="bg-white rounded-xl border-2 border-gray-100 hover:border-[#E30613] transition-all duration-200 overflow-hidden">
              <div className={`aspect-square ${logo.bgColor || 'bg-gray-50'} flex items-center justify-center overflow-hidden`}>
                <img 
                  src={`/logolar/${logo.name}`} 
                  alt={logo.displayName}
                  className="w-full h-full object-contain p-3"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.parentElement!.innerHTML = '<div class="text-gray-400 text-4xl">B</div>';
                  }}
                />
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold text-gray-800 mb-1 text-center">
                  {logo.displayName}
                </p>
                <div className="flex justify-center gap-1 mb-2">
                  <span className="text-xs text-[#E30613] bg-red-50 px-2 py-0.5 rounded-full">
                    {logo.orientation}
                  </span>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    {logo.variant}
                  </span>
                </div>
                <button
                  onClick={() => handleDownload(logo.name)}
                  className="w-full bg-[#E30613] text-white py-2 px-3 rounded-lg hover:bg-[#C00510] transition-colors text-sm font-medium flex items-center justify-center"
                >
                  <Download className="h-4 w-4 mr-2" />
                  İndir
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kullanım Kılavuzu */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Logo Kullanım Kılavuzu</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-green-50 p-5 rounded-xl border border-green-200">
            <h3 className="text-lg font-semibold text-green-800 mb-3 flex items-center">
              <span className="text-xl mr-2">✓</span> Doğru Kullanım
            </h3>
            <ul className="space-y-2 text-green-700 text-sm">
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Logo her zaman orijinal orantılarında kullanılmalıdır</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Yeterli beyaz alan (minimum %10) bırakılmalıdır</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Orijinal renk ve tasarım korunmalıdır</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Yüksek çözünürlüklü dosyalar kullanılmalıdır</span>
              </li>
            </ul>
          </div>

          <div className="bg-red-50 p-5 rounded-xl border border-red-200">
            <h3 className="text-lg font-semibold text-[#E30613] mb-3 flex items-center">
              <span className="text-xl mr-2">✗</span> Yapılmaması Gerekenler
            </h3>
            <ul className="space-y-2 text-gray-700 text-sm">
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Logoyu deforme etmek veya esnetmek</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Yetkisiz renk değişiklikleri yapmak</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Logo üzerine başka öğeler eklemek</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Logoyu düşük çözünürlükte kullanmak</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>İzin almadan ticari amaçla kullanmak</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="bg-amber-50 p-5 rounded-xl border border-amber-200">
          <h3 className="text-lg font-semibold text-amber-800 mb-2">Önemli Uyarı</h3>
          <p className="text-amber-700 text-sm leading-relaxed">
            Dernek logosu, derneğimizin kurumsal kimliğinin bir parçasıdır. Ticari amaçlı 
            kullanımlar için yazılı izin gereklidir. Kullanım izni ve detaylı bilgi için 
            <strong className="mx-1">info@bilgimezun.com.tr</strong> adresine başvurabilirsiniz.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DernekLogosu;
