import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Link as LinkIcon, Linkedin, MessageCircle, Share2, Twitter } from 'lucide-react';
import { getLinkedInShareUrl, getWhatsAppShareUrl, getXShareUrl } from '../../utils/share';

interface ShareMenuProps {
  /** Paylaşım başlığı (yerel paylaşım menüsünde kullanılır) */
  title: string;
  /** Hazır paylaşım metni (link dahil) */
  text: string;
  /** Paylaşılacak link */
  url: string;
  /** Tetikleyici butonun ek sınıfları */
  buttonClassName?: string;
  /** Küçük ikon boyutu kullan (kartlar için) */
  small?: boolean;
}

/**
 * Paylaş butonuna tıklanınca açılan menü: WhatsApp, X, LinkedIn,
 * link/metin kopyalama ve destekleyen cihazlarda yerel paylaşım.
 */
const ShareMenu: React.FC<ShareMenuProps> = ({ title, text, url, buttonClassName, small = false }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<'link' | 'text' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Menü dışına tıklanınca kapat
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, text, url });
      setOpen(false);
    } catch {
      // Kullanıcı paylaşımı iptal etti; sessizce geç
    }
  };

  const copyToClipboard = async (value: string, kind: 'link' | 'text') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch (error) {
      console.error('Clipboard error:', error);
    }
  };

  const openShareWindow = (shareUrl: string) => {
    window.open(shareUrl, '_blank', 'noopener,noreferrer,width=600,height=600');
    setOpen(false);
  };

  const iconSize = small ? 'w-4 h-4' : 'w-4 h-4 sm:w-5 sm:h-5';

  const menuItemClass =
    'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left';

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={
          buttonClassName ||
          'p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors'
        }
        aria-label="Paylaş"
        title="Paylaş"
      >
        <Share2 className={iconSize} />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-[70]"
          onClick={(e) => e.stopPropagation()}
        >
          {canNativeShare && (
            <button type="button" onClick={handleNativeShare} className={menuItemClass}>
              <Share2 className="w-4 h-4 text-gray-500" />
              Paylaş...
            </button>
          )}

          <button
            type="button"
            onClick={() => openShareWindow(getWhatsAppShareUrl(text))}
            className={menuItemClass}
          >
            <MessageCircle className="w-4 h-4 text-green-600" />
            WhatsApp
          </button>

          <button
            type="button"
            onClick={() => openShareWindow(getXShareUrl(text))}
            className={menuItemClass}
          >
            <Twitter className="w-4 h-4 text-gray-900" />
            X (Twitter)
          </button>

          <button
            type="button"
            onClick={() => openShareWindow(getLinkedInShareUrl(url))}
            className={menuItemClass}
          >
            <Linkedin className="w-4 h-4 text-blue-700" />
            LinkedIn
          </button>

          <div className="my-1 border-t border-gray-100" />

          <button
            type="button"
            onClick={() => copyToClipboard(url, 'link')}
            className={menuItemClass}
          >
            {copied === 'link' ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <LinkIcon className="w-4 h-4 text-gray-500" />
            )}
            {copied === 'link' ? 'Kopyalandı!' : 'Linki kopyala'}
          </button>

          <button
            type="button"
            onClick={() => copyToClipboard(text, 'text')}
            className={menuItemClass}
          >
            {copied === 'text' ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <Copy className="w-4 h-4 text-gray-500" />
            )}
            {copied === 'text' ? 'Kopyalandı!' : 'Metni kopyala'}
          </button>
        </div>
      )}
    </div>
  );
};

export default ShareMenu;
