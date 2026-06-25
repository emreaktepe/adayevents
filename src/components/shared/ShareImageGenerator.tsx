import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  buildEventShareText,
  buildNewsShareText
} from '../../utils/share';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type ShareImageKind = 'event' | 'news';
type ShareImageFormat = 'post' | 'story';

interface ShareImageGeneratorProps {
  kind: ShareImageKind;
  /** Etkinlik veya haber kaydı (title, image_url; etkinlikte start_date, location) */
  data: any;
  onClose: () => void;
}

const FORMATS: Record<ShareImageFormat, { width: number; height: number; label: string }> = {
  post: { width: 1080, height: 1080, label: 'Post (1080x1080)' },
  story: { width: 1080, height: 1920, label: 'Story (1080x1920)' }
};

const BRAND_NAME = 'İstanbul Bilgi Üniversitesi Mezunlar Derneği';

// Minimal palet — tek vurgu rengi, nötr tonlar
const BRAND = {
  accent: '#E30613',
  bg: '#FFFFFF',
  bgMuted: '#F4F4F5',
  text: '#18181B',
  textMuted: '#71717A',
  border: '#E4E4E7'
};

// Admin panelinde girilen saat aynen korunur (timezone kaydırması yapılmaz)
const formatEventDate = (dateString?: string): string => {
  if (!dateString) return '';
  try {
    const [datePart, timePart = ''] = String(dateString).split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return '';
    const formatted = format(new Date(year, month - 1, day), 'dd MMMM yyyy', { locale: tr });
    const time = timePart.slice(0, 5);
    return time ? `${formatted} • ${time}` : formatted;
  } catch {
    return '';
  }
};

const getLocationText = (data: any): string => {
  if (typeof data?.location === 'string') return data.location;
  if (data?.location?.address) return data.location.address;
  return '';
};

// Metni canvas genişliğine göre satırlara böler
const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  // Sığmayan kısım varsa son satıra üç nokta ekle
  const joined = lines.join(' ');
  if (joined.length < text.trim().length && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,;:]?$/, '')}…`;
  }
  return lines;
};

// Görseli alanı dolduracak şekilde (object-cover) çizer
const drawImageCover = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  const imgRatio = img.width / img.height;
  const areaRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > areaRatio) {
    sw = img.height * areaRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / areaRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
};

// Görselin tamamını gösterir (object-contain)
const drawImageContain = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  const imgRatio = img.width / img.height;
  const areaRatio = w / h;
  let dw: number;
  let dh: number;
  let dx: number;
  let dy: number;

  if (imgRatio > areaRatio) {
    dw = w;
    dh = w / imgRatio;
    dx = x;
    dy = y + (h - dh) / 2;
  } else {
    dh = h;
    dw = h * imgRatio;
    dx = x + (w - dw) / 2;
    dy = y;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
};

// Nötr arkaplan + tam görsel (story posterleri için)
const drawImageWithBlurredBackground = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  ctx.fillStyle = BRAND.bgMuted;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.filter = 'blur(36px) saturate(0.7)';
  drawImageCover(ctx, img, x - w * 0.05, y - h * 0.05, w * 1.1, h * 1.1);
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(x, y, w, h);

  drawImageContain(ctx, img, x, y, w, h);
};

const loadImage = (url: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

const ShareImageGenerator: React.FC<ShareImageGeneratorProps> = ({ kind, data, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageFormat, setImageFormat] = useState<ShareImageFormat>('post');
  const [isDrawing, setIsDrawing] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareText = kind === 'event' ? buildEventShareText(data) : buildNewsShareText(data);

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { width, height } = FORMATS[imageFormat];
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);

    const padding = 80;
    const contentWidth = width - padding * 2;
    const footerHeight = 100;
    const isStory = imageFormat === 'story';

    // Beyaz zemin
    ctx.fillStyle = BRAND.bg;
    ctx.fillRect(0, 0, width, height);

    // Görsel alanı
    const imageAreaHeight = isStory
      ? Math.round(height * 0.68)
      : Math.round(height * 0.55);
    const img = data.image_url ? await loadImage(data.image_url) : null;

    if (img) {
      if (isStory) {
        drawImageWithBlurredBackground(ctx, img, 0, 0, width, imageAreaHeight);
      } else {
        ctx.fillStyle = BRAND.bgMuted;
        ctx.fillRect(0, 0, width, imageAreaHeight);
        drawImageContain(ctx, img, 0, 0, width, imageAreaHeight);
      }
    } else {
      ctx.fillStyle = BRAND.bgMuted;
      ctx.fillRect(0, 0, width, imageAreaHeight);
    }

    // İnce ayırıcı çizgi
    ctx.fillStyle = BRAND.border;
    ctx.fillRect(0, imageAreaHeight, width, 1);

    // Alt bölüm — silik marka kırmızısı zemin
    const bottomGradient = ctx.createLinearGradient(0, imageAreaHeight, 0, height);
    bottomGradient.addColorStop(0, 'rgba(227, 6, 19, 0.04)');
    bottomGradient.addColorStop(1, 'rgba(227, 6, 19, 0.10)');
    ctx.fillStyle = bottomGradient;
    ctx.fillRect(0, imageAreaHeight + 1, width, height - imageAreaHeight - 1);

    // Tek marka vurgusu
    ctx.fillStyle = BRAND.accent;
    ctx.fillRect(padding, imageAreaHeight + 56, 48, 3);

    let cursorY = imageAreaHeight + 100;

    // Tür etiketi
    ctx.font = '500 28px Inter, Arial, sans-serif';
    ctx.fillStyle = BRAND.textMuted;
    ctx.fillText(
      (kind === 'event' ? 'Etkinlik' : 'Haber').toUpperCase(),
      padding,
      cursorY
    );
    cursorY += 56;

    // Başlık
    ctx.font = '600 56px Inter, Arial, sans-serif';
    ctx.fillStyle = BRAND.text;
    const titleLines = wrapText(ctx, String(data.title || ''), contentWidth, isStory ? 4 : 3);
    titleLines.forEach((line) => {
      ctx.fillText(line, padding, cursorY);
      cursorY += 68;
    });

    cursorY += 24;

    // Etkinlik detayları
    if (kind === 'event') {
      ctx.font = '400 36px Inter, Arial, sans-serif';
      ctx.fillStyle = BRAND.textMuted;

      const dateText = formatEventDate(data.start_date);
      if (dateText) {
        ctx.fillText(dateText, padding, cursorY);
        cursorY += 52;
      }

      const locationText = getLocationText(data);
      if (locationText) {
        const locationLines = wrapText(ctx, locationText, contentWidth, 2);
        locationLines.forEach((line) => {
          ctx.fillText(line, padding, cursorY);
          cursorY += 48;
        });
      }
    }

    // Alt bilgi
    ctx.fillStyle = BRAND.border;
    ctx.fillRect(padding, height - footerHeight, contentWidth, 1);

    ctx.font = '400 26px Inter, Arial, sans-serif';
    ctx.fillStyle = BRAND.textMuted;
    ctx.fillText(BRAND_NAME, padding, height - footerHeight + 44);

    ctx.font = '400 24px Inter, Arial, sans-serif';
    ctx.fillText(window.location.host, padding, height - footerHeight + 78);

    setIsDrawing(false);
  }, [data, imageFormat, kind]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) {
        alert('Görsel oluşturulamadı. Kapak görseli farklı bir alan adından geliyorsa indirme engellenebilir.');
        return;
      }
      const link = document.createElement('a');
      const safeTitle = String(data.title || 'paylasim')
        .toLowerCase()
        .replace(/[^a-z0-9ğüşöçı]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50);
      link.download = `${safeTitle}-${imageFormat}.png`;
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    }, 'image/png');
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Clipboard error:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-[80] p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Paylaşım Görseli</h2>
            <p className="text-xs text-gray-500 mt-0.5">{data.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {/* Format seçimi */}
          <div className="flex items-center gap-2 mb-4">
            {(Object.keys(FORMATS) as ShareImageFormat[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setImageFormat(key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                  imageFormat === key
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {FORMATS[key].label}
              </button>
            ))}
          </div>

          {/* Önizleme */}
          <div className="flex justify-center bg-gray-50 rounded-xl p-4 border border-gray-100">
            <canvas
              ref={canvasRef}
              className={`rounded-lg shadow-md max-w-full h-auto ${
                imageFormat === 'story' ? 'max-h-[55vh]' : 'max-h-[45vh]'
              }`}
              style={{ opacity: isDrawing ? 0.5 : 1 }}
            />
          </div>

          {/* Hazır açıklama metni */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-gray-700">Hazır Açıklama Metni</label>
              <button
                type="button"
                onClick={handleCopyCaption}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Kopyalandı!' : 'Kopyala'}
              </button>
            </div>
            <pre className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap font-sans">
              {shareText}
            </pre>
          </div>

          {/* Aksiyonlar */}
          <div className="flex justify-end mt-5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={isDrawing}
              className="inline-flex items-center gap-2 bg-gray-900 text-white py-2.5 px-6 rounded-xl font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              PNG İndir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareImageGenerator;
