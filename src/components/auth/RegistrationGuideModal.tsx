import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Mail,
  ClipboardList,
  CreditCard,
  ShieldCheck,
  BookOpen,
  PlayCircle,
  Check,
  Clock,
} from 'lucide-react';
import { DuesService } from '../../services/duesService';

interface RegistrationGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * "Nasıl üye olurum" videosu. /public/video/ altındaki bir dosyaya işaret
   * edebilir (örn: "/video/nasil-uye-olurum.mp4") veya tam URL olabilir.
   * Dosya bulunmazsa kart "yakında" placeholder olarak gösterilir.
   */
  videoSrc?: string;
  /**
   * Video MIME türü. Varsayılan "video/mp4".
   * Webm/ogg vb. kullanılacaksa override edilebilir.
   */
  videoType?: string;
  /**
   * El kitabı PDF veya sayfa URL'i.
   */
  handbookUrl?: string;
  /**
   * Sağ üst köşede gösterilecek logo URL'i.
   */
  logoUrl?: string;
}

const DEFAULT_LOGO_URL = '/logolar/logobeyaz2.jpeg';
// /public/video klasöründeki tanıtım filmi. Türkçe karakterler içerdiği için
// encodeURI ile güvenli URL'e çeviriyoruz (Apache/XAMPP UTF-8 path uyumu için).
// videoSrc prop'u veya VITE_REGISTRATION_GUIDE_VIDEO_SRC env'i ile override
// edilebilir.
const DEFAULT_VIDEO_SRC = encodeURI('/video/BilgimezunTanıtım.mp4');

interface Step {
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  title: string;
  short: string;
  bullets: string[];
}

// Tüm adımlar tek bir marka temasını paylaşır:
// kırmızı (primary), lacivert (secondary) ve altın (accent) dışına çıkmaz.
// Adımlar arasındaki ayrımı, sadece ikonun arka plan tonu sağlar.
function getRegistrationSteps(): Step[] {
  const initial = DuesService.getInitialMembershipFee().toLocaleString('tr-TR');
  const annual = DuesService.getAnnualMembershipDues().toLocaleString('tr-TR');
  const footnote = DuesService.getAidatTarifesiFootnote();

  return [
    {
      icon: UserPlus,
      badge: 'Adım 1',
      title: 'Kayıt',
      short: 'E-posta adresinizle ücretsiz hesabınızı oluşturun.',
      bullets: [
        'Geçerli bir e-posta adresi girin',
        'En az 8 karakterlik güçlü bir şifre belirleyin (büyük/küçük harf + rakam)',
        'Hesabınız 1 dakikada hazır olur',
      ],
    },
    {
      icon: Mail,
      badge: 'Adım 2',
      title: 'E-posta Doğrulama',
      short: 'Size gönderilen linke tıklayın.',
      bullets: [
        'Kayıt sonrası e-postanıza bir doğrulama linki gelir',
        'Linke tıklayarak hesabınızı aktive edin',
        'Spam / Gereksiz klasörünü kontrol etmeyi unutmayın',
      ],
    },
    {
      icon: ClipboardList,
      badge: 'Adım 3',
      title: 'Üyelik Başvuru Formu',
      short: 'Kişisel ve eğitim bilgilerinizi paylaşın, belgeleri yükleyin.',
      bullets: [
        'Kişisel bilgiler: ad, soyad, telefon, TC kimlik no',
        'Eğitim: fakülte, bölüm, mezuniyet yılı',
        'Belgeler: imzalı başvuru formu + mezuniyet belgesi (PDF)',
        'KVKK · Kullanım Şartları · Gizlilik onayları',
      ],
    },
    {
      icon: CreditCard,
      badge: 'Adım 4',
      title: 'Aidat Ödemesi',
      short: `İlk Üyelik Aidatı : ${initial} TL; Yıllık Aidat : ${annual} TL. Havale ve dekont yükleme.`,
      bullets: [
        `İlk Üyelik Aidatı : ${initial} TL`,
        `Yıllık Aidat : ${annual} TL`,
        `*${footnote}`,
        'Başvuru sonrası IBAN bilgileri ekranda iletilir; havale dekontunu sisteme yükleyin',
      ],
    },
    {
      icon: ShieldCheck,
      badge: 'Adım 5',
      title: 'Admin Onayı',
      short: 'Üyelik dosyanız ve aidatınız birlikte değerlendirilir.',
      bullets: [
        'Yöneticilerimiz başvurunuzu inceler',
        'Onay sonrası tüm mezun ayrıcalıklarına erişirsiniz',
        'Sonuç hakkında e-posta ile bilgilendirilirsiniz',
      ],
    },
  ];
}

const HANDBOOK_URL_DEFAULT = '/docs/Bilgi-Mezun-El-Kitabi.pdf';

const RegistrationGuideModal: React.FC<RegistrationGuideModalProps> = ({
  isOpen,
  onClose,
  videoSrc = DEFAULT_VIDEO_SRC,
  videoType = 'video/mp4',
  handbookUrl = HANDBOOK_URL_DEFAULT,
  logoUrl = DEFAULT_LOGO_URL,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [showFinish, setShowFinish] = useState(false);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [videoError, setVideoError] = useState(false);
  // null = henüz kontrol edilmedi, true/false = sonuç
  const [videoAvailable, setVideoAvailable] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const steps = useMemo(() => getRegistrationSteps(), []);

  const totalSteps = steps.length;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  // Video kartını yalnızca dosya gerçekten varsa aktif göster
  const hasVideo = Boolean(videoSrc) && !videoError && videoAvailable === true;

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
      setShowFinish(false);
      setIsPlayingVideo(false);
      setVideoError(false);
    }
  }, [isOpen]);

  // Modal açılınca video dosyasının varlığını HEAD isteğiyle hafifçe kontrol et
  useEffect(() => {
    if (!isOpen || !videoSrc) {
      setVideoAvailable(false);
      return;
    }
    let cancelled = false;
    setVideoAvailable(null);
    fetch(videoSrc, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        setVideoAvailable(res.ok);
      })
      .catch(() => {
        if (!cancelled) setVideoAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, videoSrc]);

  // Modal kapanırsa veya video oynatma durdurulursa videoyu pause'a al
  useEffect(() => {
    if (!isPlayingVideo && videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // ignore
      }
    }
  }, [isPlayingVideo]);

  // ESC ile kapat + arkaplandaki scroll'u kilitle
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Video açıksa önce videoyu kapat, modal açık kalsın
        if (isPlayingVideo) {
          setIsPlayingVideo(false);
          return;
        }
        onClose();
        return;
      }
      // Video oynarken ok tuşları videonun kontrolünde olsun
      if (isPlayingVideo) return;
      if (e.key === 'ArrowRight') {
        if (showFinish) return;
        if (isLast) setShowFinish(true);
        else setStepIndex((i) => Math.min(i + 1, totalSteps - 1));
      }
      if (e.key === 'ArrowLeft') {
        if (showFinish) {
          setShowFinish(false);
          return;
        }
        setStepIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, isLast, showFinish, totalSteps, onClose, isPlayingVideo]);

  const progressPct = useMemo(() => {
    if (showFinish) return 100;
    return Math.round(((stepIndex + 1) / totalSteps) * 100);
  }, [stepIndex, totalSteps, showFinish]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (isLast) {
      setShowFinish(true);
    } else {
      setStepIndex((i) => Math.min(i + 1, totalSteps - 1));
    }
  };

  const handlePrev = () => {
    if (showFinish) {
      setShowFinish(false);
      return;
    }
    setStepIndex((i) => Math.max(i - 1, 0));
  };

  const goToStep = (idx: number) => {
    setShowFinish(false);
    setStepIndex(idx);
  };

  const current = steps[stepIndex];
  const Icon = current.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 sm:py-10 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reg-guide-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst gradyan başlık şeridi — marka kırmızısı (primary) */}
        <div className="relative bg-gradient-to-r from-primary-700 via-primary to-primary-800 text-white px-6 sm:px-8 pt-6 pb-5">
          {/* Sağ üst köşe — Bilgi Mezun logosu */}
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-white rounded-lg shadow-md ring-1 ring-white/40 p-1.5 sm:p-2">
            <img
              src={logoUrl}
              alt="Bilgi Mezunlar Derneği"
              className="h-9 w-9 sm:h-11 sm:w-11 object-contain"
              draggable={false}
            />
          </div>

          {/* Sol üst köşe — kapat butonu (logoyla çakışmaması için sola alındı) */}
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="absolute top-3 left-3 sm:top-4 sm:left-4 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Logo ve X butonunun altında bilgilendirme bloğu için üstten boşluk */}
          <div className="pt-12 sm:pt-14 pr-16 sm:pr-20">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-white/80">
              <Clock className="h-3.5 w-3.5" />
              <span>1 dakikalık hızlı tur</span>
            </div>
            <h2 id="reg-guide-title" className="mt-1 text-xl sm:text-2xl font-bold leading-tight">
              Üyelik süreciniz nasıl ilerleyecek?
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Mezun olduğunuz andan ayrıcalıklı üyeliğinize kadar 5 adımlık yolculuk.
            </p>
          </div>

          {/* İlerleme barı */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-white/85 mb-1.5">
              <span className="font-medium">
                {showFinish ? 'Tamamlandı' : `${stepIndex + 1} / ${totalSteps}`}
              </span>
              <span className="font-semibold">%{progressPct}</span>
            </div>
            <div className="h-1.5 w-full bg-white/25 rounded-full overflow-hidden">
              <div
                className="h-full bg-white transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Adım göstergesi (klikleyebilir) */}
        <div className="px-4 sm:px-8 pt-4">
          <ol className="flex items-center justify-between gap-1 sm:gap-2">
            {steps.map((s, idx) => {
              const isCompleted = idx < stepIndex || showFinish;
              const isCurrent = idx === stepIndex && !showFinish;
              return (
                <li key={s.title} className="flex-1 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => goToStep(idx)}
                    aria-label={`${s.badge}: ${s.title}`}
                    className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold transition-all
                      ${isCompleted
                        ? 'bg-primary-700 text-white shadow-sm'
                        : isCurrent
                          ? 'bg-primary text-white shadow-md ring-4 ring-primary-50'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : idx + 1}
                  </button>
                  <span
                    className={`hidden sm:block mt-1.5 text-[11px] font-medium text-center leading-tight ${
                      isCurrent ? 'text-primary-800' : 'text-gray-500'
                    }`}
                  >
                    {s.title}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* İçerik bölgesi (kaydırılabilir) */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
          {!showFinish ? (
            <div key={stepIndex} className="animate-[fadeIn_220ms_ease-out]">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-primary-50 ring-1 ring-primary-100 flex items-center justify-center">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-primary">
                    {current.badge}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900">
                    {current.title}
                  </h3>
                  <p className="mt-1 text-sm sm:text-base text-gray-600">
                    {current.short}
                  </p>
                </div>
              </div>

              <ul className="mt-5 space-y-2.5">
                {current.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100"
                  >
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary-50 flex items-center justify-center mt-0.5">
                      <Check className="h-3 w-3 text-primary" />
                    </span>
                    <span className="text-sm text-gray-700 leading-relaxed">{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            // Bitiriş ekranı
            <div className="animate-[fadeIn_220ms_ease-out] text-center py-2">
              <div className="mx-auto w-16 h-16 rounded-full bg-primary-50 ring-4 ring-primary-50/60 flex items-center justify-center">
                <ShieldCheck className="h-8 w-8 text-primary" />
              </div>
              <h3 className="mt-4 text-xl sm:text-2xl font-bold text-gray-900">
                Süreci tanıdınız!
              </h3>
              <p className="mt-1.5 text-sm sm:text-base text-gray-600 max-w-md mx-auto">
                Daha fazla detay için aşağıdaki kaynaklardan birini incelemenizi öneririz.
                Hazır olduğunuzda kayıt formuna devam edebilirsiniz.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={handbookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 text-left p-4 rounded-xl border-2 border-gray-200 hover:border-primary hover:bg-primary-50/40 transition-all"
                >
                  <span className="flex-shrink-0 w-11 h-11 rounded-lg bg-primary-50 group-hover:bg-primary-100 flex items-center justify-center transition-colors">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-gray-900">
                      Mezun El Kitabı
                    </span>
                    <span className="block text-xs text-gray-600 mt-0.5">
                      Tüm süreçleri detaylı PDF olarak okuyun
                    </span>
                  </span>
                </a>

                {hasVideo ? (
                  <button
                    type="button"
                    onClick={() => setIsPlayingVideo(true)}
                    className="group flex items-start gap-3 text-left p-4 rounded-xl border-2 border-gray-200 hover:border-secondary hover:bg-secondary-50/40 transition-all"
                  >
                    <span className="flex-shrink-0 w-11 h-11 rounded-lg bg-secondary-50 group-hover:bg-secondary-100 flex items-center justify-center transition-colors">
                      <PlayCircle className="h-6 w-6 text-secondary" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-gray-900">
                        Nasıl Üye Olurum? Videosu
                      </span>
                      <span className="block text-xs text-gray-600 mt-0.5">
                        Süreci adım adım izleyerek öğrenin
                      </span>
                    </span>
                  </button>
                ) : (
                  <div
                    className="flex items-start gap-3 text-left p-4 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 cursor-not-allowed"
                    title="Video yakında eklenecek"
                  >
                    <span className="flex-shrink-0 w-11 h-11 rounded-lg bg-gray-100 flex items-center justify-center">
                      <PlayCircle className="h-6 w-6 text-gray-400" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-gray-500">
                        Nasıl Üye Olurum? Videosu
                      </span>
                      <span className="block text-xs text-gray-500 mt-0.5">
                        Çok yakında burada olacak
                      </span>
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-primary text-white font-semibold hover:bg-primary-700 transition-colors shadow-sm"
              >
                Kayıt Formuna Devam Et
              </button>
            </div>
          )}
        </div>

        {/* Alt navigasyon */}
        <div className="border-t border-gray-100 bg-gray-50/80 px-6 sm:px-8 py-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirst && !showFinish}
            className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${isFirst && !showFinish
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-700 hover:bg-gray-200/70'}`}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Önceki
          </button>

          {!showFinish ? (
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 underline-offset-4 hover:underline"
            >
              Şimdilik atla
            </button>
          ) : (
            <span className="text-xs text-gray-500 hidden sm:inline">
              Hazır olduğunuzda formu doldurun
            </span>
          )}

          {!showFinish && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center px-5 py-2.5 rounded-lg bg-primary text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-sm"
            >
              {isLast ? 'Bitir' : 'Sonraki'}
              <ChevronRight className="h-4 w-4 ml-1" />
            </button>
          )}
        </div>

        {/* Inline video oynatıcı (modal içinde lightbox) */}
        {isPlayingVideo && hasVideo && (
          <div className="absolute inset-0 z-10 bg-black flex flex-col animate-[fadeIn_180ms_ease-out]">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-black/90 text-white">
              <div className="flex items-center gap-2 text-sm font-medium">
                <PlayCircle className="h-5 w-5 text-white/80" />
                <span>Nasıl Üye Olurum?</span>
              </div>
              <button
                type="button"
                onClick={() => setIsPlayingVideo(false)}
                aria-label="Videoyu kapat"
                className="inline-flex items-center gap-1.5 text-sm text-white/85 hover:text-white px-3 py-1.5 rounded-md hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                Geri
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center bg-black">
              <video
                ref={videoRef}
                src={videoSrc}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onError={() => {
                  setVideoError(true);
                  setIsPlayingVideo(false);
                }}
                className="max-h-full max-w-full"
              >
                <source src={videoSrc} type={videoType} />
                Tarayıcınız HTML5 video oynatmayı desteklemiyor.
              </video>
            </div>
          </div>
        )}
      </div>

      {/* Lokal animasyon: fadeIn */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default RegistrationGuideModal;
