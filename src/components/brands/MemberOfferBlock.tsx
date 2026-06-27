import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Copy, Gift, Lock, LogIn } from 'lucide-react';

interface MemberOfferBlockProps {
  isMember: boolean;
  offerTitle?: string | null;
  offerDescription?: string | null;
  discountCode?: string | null;
  validUntil?: string | null;
}

const MemberOfferBlock: React.FC<MemberOfferBlockProps> = ({
  isMember,
  offerTitle,
  offerDescription,
  discountCode,
  validUntil,
}) => {
  const [copied, setCopied] = React.useState(false);

  const hasOffer = !!(offerTitle || offerDescription || discountCode);
  if (!hasOffer) return null;

  const copyCode = async () => {
    if (!discountCode) return;
    try {
      await navigator.clipboard.writeText(discountCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (!isMember) {
    return (
      <div className="relative rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-6 overflow-hidden">
        <div className="absolute inset-0 backdrop-blur-[2px] bg-white/40" />
        <div className="relative text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-600">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">Mezunlara Özel Avantaj</h3>
          <p className="text-sm text-gray-600 max-w-sm mx-auto">
            Bu markanın indirim ve kampanya detaylarını görmek için dernek üyesi olarak giriş yapın.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Giriş Yap
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/30 p-6">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
          <Gift className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Mezunlara Özel</p>
          {offerTitle && <h3 className="mt-1 text-lg font-bold text-gray-900">{offerTitle}</h3>}
          {offerDescription && (
            <p className="mt-2 text-sm text-gray-600 leading-relaxed whitespace-pre-line">{offerDescription}</p>
          )}
          {validUntil && (
            <p className="mt-2 text-xs text-gray-500">
              Geçerlilik: {new Date(validUntil).toLocaleDateString('tr-TR')}
            </p>
          )}
          {discountCode && (
            <div className="mt-4 flex items-center gap-2">
              <code className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-emerald-200 font-mono text-sm font-bold text-gray-900 tracking-wider">
                {discountCode}
              </code>
              <button
                type="button"
                onClick={copyCode}
                className="flex-shrink-0 p-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                aria-label="Kodu kopyala"
              >
                {copied ? <CheckCircle className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MemberOfferBlock;
