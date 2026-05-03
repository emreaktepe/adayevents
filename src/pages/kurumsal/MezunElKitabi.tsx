import React, { useState } from 'react';
import { Download, ExternalLink, FileText, BookOpen, Users, Calendar, Briefcase, Shield } from 'lucide-react';
import Button from '../../components/ui/Button';

const PDF_URL = '/docs/Bilgi-Mezun-El-Kitabi.pdf';
const PDF_FILENAME = 'Bilgi-Mezun-El-Kitabi.pdf';

const highlights = [
  {
    icon: Users,
    title: 'Mezun Topluluğu',
    description: 'Bilgi Mezunlar Derneği üyelik avantajları ve topluluk hakkında bilgiler.',
  },
  {
    icon: Calendar,
    title: 'Etkinlikler',
    description: 'Yıl boyunca düzenlenen networking, kariyer ve sosyal etkinlikler.',
  },
  {
    icon: Briefcase,
    title: 'Kariyer Fırsatları',
    description: 'Mezunlara özel iş ilanları, mentorluk ve profesyonel gelişim imkânları.',
  },
  {
    icon: Shield,
    title: 'Üyelik Hak ve Sorumlulukları',
    description: 'Üyelik süreci, aidat bilgisi ve dernek tüzüğüne dair önemli notlar.',
  },
];

const MezunElKitabi: React.FC = () => {
  const [pdfLoaded, setPdfLoaded] = useState(false);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = PDF_URL;
    link.download = PDF_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-gradient-to-b from-[#FDF5F3] to-white min-h-screen">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-[#E30613] to-[#C00510]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <div className="flex-shrink-0">
              <div className="w-24 h-24 md:w-32 md:h-32 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                <BookOpen className="w-12 h-12 md:w-16 md:h-16 text-white" />
              </div>
            </div>
            <div className="text-center md:text-left flex-1">
              <p className="text-white/80 text-sm font-medium uppercase tracking-wider mb-2">
                Kurumsal Yayın
              </p>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-4 leading-tight">
                Bilgi Mezun El Kitabı
              </h1>
              <p className="text-white/90 text-base md:text-lg max-w-2xl">
                İstanbul Bilgi Üniversitesi Mezunlar Derneği'nin tanıtımı, üyelik bilgileri,
                kazanımlar ve faaliyetlerimize dair tüm bilgileri içeren resmi rehber.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start mt-6">
                <Button
                  size="lg"
                  onClick={handleDownload}
                  className="bg-white text-[#E30613] hover:bg-red-50 w-full sm:w-auto"
                >
                  <Download className="h-5 w-5 mr-2" />
                  PDF'i İndir
                </Button>
                <a href={PDF_URL} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white text-white hover:bg-white hover:text-[#E30613] w-full sm:w-auto"
                  >
                    <ExternalLink className="h-5 w-5 mr-2" />
                    Yeni Sekmede Aç
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Highlights */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
            El Kitabında Neler Var?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Mezunlarımıza yönelik tüm kurumsal bilgiler tek bir kaynakta toplandı.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#E30613]/30 transition-all p-6 group"
              >
                <div className="w-12 h-12 rounded-lg bg-[#E30613]/10 group-hover:bg-[#E30613]/15 flex items-center justify-center mb-4 transition-colors">
                  <Icon className="h-6 w-6 text-[#E30613]" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#E30613] flex items-center justify-center flex-shrink-0">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-gray-900 truncate">
                  Bilgi-Mezun-El-Kitabi.pdf
                </div>
                <div className="text-xs text-gray-500">
                  Resmi yayın · PDF belgesi
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <a href={PDF_URL} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  Yeni Sekme
                </Button>
              </a>
              <Button size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-1.5" />
                İndir
              </Button>
            </div>
          </div>

          {/* PDF Embed */}
          <div className="relative bg-gray-100" style={{ height: '85vh', minHeight: '600px' }}>
            {!pdfLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#E30613] mx-auto mb-3"></div>
                  <p className="text-sm text-gray-600">PDF yükleniyor…</p>
                </div>
              </div>
            )}
            <object
              data={`${PDF_URL}#view=FitH&toolbar=1&navpanes=0`}
              type="application/pdf"
              className="w-full h-full"
              onLoad={() => setPdfLoaded(true)}
              aria-label="Bilgi Mezun El Kitabı PDF görüntüleyici"
            >
              <iframe
                src={`${PDF_URL}#view=FitH`}
                className="w-full h-full border-0"
                title="Bilgi Mezun El Kitabı"
                onLoad={() => setPdfLoaded(true)}
              />
              {/* Fallback for browsers that can't display PDF inline */}
              <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                <FileText className="h-16 w-16 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  PDF tarayıcınızda görüntülenemiyor
                </h3>
                <p className="text-gray-600 mb-6 max-w-md">
                  El kitabını görüntülemek için indirebilir veya yeni sekmede açabilirsiniz.
                </p>
                <div className="flex gap-3">
                  <Button onClick={handleDownload}>
                    <Download className="h-4 w-4 mr-2" />
                    PDF'i İndir
                  </Button>
                  <a href={PDF_URL} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Yeni Sekmede Aç
                    </Button>
                  </a>
                </div>
              </div>
            </object>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 text-center">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Daha fazla bilgi almak ister misiniz?
          </h3>
          <p className="text-gray-600 mb-5">
            Üyelik, etkinlikler ve faaliyetlerimiz hakkında sorularınız için bize ulaşın.
          </p>
          <a href="mailto:info@bilgimezun.com.tr">
            <Button variant="outline">
              info@bilgimezun.com.tr
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
};

export default MezunElKitabi;
