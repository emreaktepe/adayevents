import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  FileText,
  ChevronRight,
  Lightbulb,
  ArrowUp,
  BookMarked,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import {
  handbookIntro,
  handbookSections,
  handbookQuickTips,
  TECHNICAL_HANDBOOK_URL,
  TECHNICAL_HANDBOOK_FILENAME,
  type HandbookSection,
} from '../../data/mezunElKitabiContent';

const SectionBlock: React.FC<{ section: HandbookSection }> = ({ section }) => {
  const Icon = section.icon;

  return (
    <section id={section.id} className="scroll-mt-24">
      <div className="flex items-start gap-4 mb-6">
        <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-[#E30613]/10 flex items-center justify-center">
          <Icon className="h-7 w-7 text-[#E30613]" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#E30613]">
            Bölüm {section.number}
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
            {section.title}
          </h2>
          <p className="text-gray-500 mt-1">{section.subtitle}</p>
        </div>
      </div>

      <p className="text-gray-700 text-base leading-relaxed mb-6">{section.intro}</p>

      {section.bullets.length > 0 && (
        <ul className="space-y-2.5 mb-8">
          {section.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-3 text-gray-700">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E30613] flex-shrink-0" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      )}

      {section.image && (
        <figure className="mb-8">
          <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-md bg-gray-100">
            <img
              src={section.image}
              alt={section.imageAlt || section.title}
              className="w-full"
              loading="lazy"
            />
          </div>
          {section.imageCaption && (
            <figcaption className="mt-2 text-sm text-gray-500 text-center italic">
              {section.imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {section.steps && section.steps.length > 0 && (
        <div className="space-y-6 mb-8">
          {section.steps.map((step, idx) => (
            <figure
              key={step.title}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <div className="flex items-center gap-3 px-5 py-4 bg-gray-50 border-b border-gray-100">
                <span className="w-8 h-8 rounded-full bg-[#E30613] text-white text-sm font-bold flex items-center justify-center flex-shrink-0">
                  {idx + 1}
                </span>
                <div>
                  <div className="font-semibold text-gray-900">{step.title}</div>
                  <div className="text-sm text-gray-600">{step.description}</div>
                </div>
              </div>
              {step.image && (
                <div className="p-3 bg-gray-100">
                  <img
                    src={step.image}
                    alt={step.imageAlt || step.title}
                    className="w-full rounded-xl border border-gray-200 shadow-sm"
                    loading="lazy"
                  />
                </div>
              )}
            </figure>
          ))}
        </div>
      )}

      {section.tip && (
        <div className="flex gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 mb-6">
          <Lightbulb className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-900">{section.tip}</p>
        </div>
      )}

      {section.link && (
        <Link
          to={section.link.href}
          className="inline-flex items-center gap-1.5 text-[#E30613] font-semibold hover:underline"
        >
          {section.link.label}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </section>
  );
};

const MezunElKitabi: React.FC = () => {
  const [activeSection, setActiveSection] = useState(handbookSections[0].id);
  const [showTechnical, setShowTechnical] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: [0, 0.25, 0.5] }
    );

    handbookSections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    const onScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadTechnical = () => {
    const link = document.createElement('a');
    link.href = TECHNICAL_HANDBOOK_URL;
    link.download = TECHNICAL_HANDBOOK_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-[#FDF5F3] min-h-screen">
      {/* Cover */}
      <div className="relative bg-gradient-to-br from-[#E30613] via-[#C00510] to-[#7f1d1d] overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white blur-3xl translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-white blur-3xl -translate-x-1/3 translate-y-1/3" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="flex flex-col lg:flex-row items-center gap-10">
            <div className="flex-shrink-0">
              <div className="bg-white rounded-2xl p-4 shadow-2xl">
                <img
                  src="/logolar/logokırmızı.jpeg"
                  alt="Bilgi Mezunlar Derneği"
                  className="h-20 md:h-28 w-auto object-contain"
                />
              </div>
            </div>

            <div className="flex-1 text-center lg:text-left">
              <p className="text-white/70 text-sm font-semibold uppercase tracking-[0.2em] mb-3">
                {handbookIntro.eyebrow}
              </p>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-4">
                {handbookIntro.title}
              </h1>
              <p className="text-xl text-white/90 font-medium mb-3">
                {handbookIntro.subtitle}
              </p>
              <p className="text-white/80 text-base md:text-lg max-w-2xl leading-relaxed">
                {handbookIntro.description}
              </p>

              <div className="flex flex-wrap gap-3 justify-center lg:justify-start mt-8">
                <button
                  type="button"
                  onClick={() => scrollTo(handbookSections[0].id)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#E30613] font-semibold hover:bg-red-50 transition-colors shadow-lg"
                >
                  <BookMarked className="h-5 w-5" />
                  Rehberi Keşfet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTechnical(true);
                    setTimeout(() => {
                      document.getElementById('teknik-el-kitabi')?.scrollIntoView({ behavior: 'smooth' });
                    }, 100);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-white/40 text-white font-semibold hover:bg-white/10 transition-colors"
                >
                  <FileText className="h-5 w-5" />
                  Teknik El Kitabı (PDF)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile TOC chips */}
      <div className="lg:hidden sticky top-16 z-40 bg-white/95 backdrop-blur border-b border-gray-200 overflow-x-auto">
        <div className="flex gap-2 px-4 py-3 min-w-max">
          {handbookSections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollTo(s.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activeSection === s.id
                  ? 'bg-[#E30613] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {s.number}. {s.title.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex gap-12">
          {/* Desktop sidebar TOC */}
          <aside className="hidden lg:block w-56 flex-shrink-0">
            <nav className="sticky top-24 space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 px-3">
                İçindekiler
              </p>
              {handbookSections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollTo(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    activeSection === s.id
                      ? 'bg-[#E30613] text-white font-medium'
                      : 'text-gray-600 hover:bg-white hover:text-gray-900'
                  }`}
                >
                  <span className="text-xs opacity-70 mr-1.5">{s.number}</span>
                  {s.title}
                </button>
              ))}
              <div className="pt-4 mt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowTechnical(true);
                    scrollTo('teknik-el-kitabi');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-gray-500 hover:bg-white hover:text-gray-900 flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Teknik El Kitabı
                </button>
              </div>
            </nav>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0 space-y-20">
            {handbookSections.map((section) => (
              <SectionBlock key={section.id} section={section} />
            ))}

            {/* Quick tips */}
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Lightbulb className="h-6 w-6 text-[#E30613]" />
                Pratik İpuçları
              </h2>
              <ul className="space-y-3">
                {handbookQuickTips.map((tip) => (
                  <li key={tip} className="flex items-start gap-3 text-gray-700">
                    <ChevronRight className="h-5 w-5 text-[#E30613] flex-shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Technical handbook */}
            <section id="teknik-el-kitabi" className="scroll-mt-24">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowTechnical(!showTechnical)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
                      <FileText className="h-6 w-6 text-gray-600" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">Teknik El Kitabı (PDF)</h2>
                      <p className="text-sm text-gray-500">
                        Sistem detayları, roller, erişim matrisi ve yönetici referansı
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`h-5 w-5 text-gray-400 transition-transform ${showTechnical ? 'rotate-90' : ''}`}
                  />
                </button>

                {showTechnical && (
                  <div className="border-t border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-4 bg-gray-50">
                      <div className="text-sm text-gray-600">
                        Detaylı platform dokümantasyonu — yöneticiler ve teknik referans için
                      </div>
                      <div className="flex gap-2">
                        <a href={TECHNICAL_HANDBOOK_URL} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm">
                            <ExternalLink className="h-4 w-4 mr-1.5" />
                            Yeni Sekme
                          </Button>
                        </a>
                        <Button size="sm" onClick={handleDownloadTechnical}>
                          <Download className="h-4 w-4 mr-1.5" />
                          İndir
                        </Button>
                      </div>
                    </div>
                    <div className="relative bg-gray-100" style={{ height: '70vh', minHeight: '500px' }}>
                      <iframe
                        src={`${TECHNICAL_HANDBOOK_URL}#view=FitH`}
                        className="w-full h-full border-0"
                        title="Teknik El Kitabı PDF"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Contact CTA */}
            <div className="text-center py-8">
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Sorularınız mı var?
              </h3>
              <p className="text-gray-600 mb-5">
                Dernek ekibimiz size yardımcı olmaktan memnuniyet duyar.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a href="mailto:info@bilgimezun.com.tr">
                  <Button variant="outline">info@bilgimezun.com.tr</Button>
                </a>
                <Link to="/kurumsal/iletisim">
                  <Button>İletişim Sayfası</Button>
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Scroll to top */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 w-12 h-12 rounded-full bg-[#E30613] text-white shadow-lg hover:bg-[#C00510] transition-colors flex items-center justify-center z-50"
          aria-label="Yukarı çık"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};

export default MezunElKitabi;
