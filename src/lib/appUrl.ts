/**
 * Uygulamanın public (production) base URL'ini güvenli şekilde döndürür.
 *
 * Öncelik sırası:
 *  1) `VITE_PUBLIC_APP_URL` env değişkeni (en güvenli — production deploy'unda set edilmeli)
 *  2) Tarayıcıdayız ve `window.location.origin` LOCAL DEĞİL ise → onu kullan
 *  3) Aksi halde production fallback sabiti
 *
 * Bu helper özellikle TRANSACTIONAL EMAIL içeriklerinde kullanılmalıdır.
 * Emailler içine `window.location.origin`'i doğrudan koymak çok büyük bir hatadır:
 * adminin/dev'in tarayıcısı `localhost:5173` ise mailde de o link gidiyor!
 */

/** En son fallback — env yoksa ve tarayıcı local ise burası kullanılır. */
const PRODUCTION_FALLBACK_URL = 'https://www.bilgimezun.com.tr';

/** localhost / private network tespiti */
const LOCAL_URL_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|172\.(1[6-9]|2\d|3[0-1])\.|192\.168\.|\[?::1\]?)(:|\/|$)/i;

function isLocalOrigin(origin: string): boolean {
  return LOCAL_URL_PATTERN.test(origin);
}

function normalize(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Public app URL'i döndürür (örn. `https://www.bilgimezun.com.tr`).
 * Mail içeriklerinde **mutlaka** bu fonksiyonu kullanın, `window.location.origin` değil.
 */
export function getPublicAppUrl(): string {
  const envUrl = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim();
  if (envUrl) return normalize(envUrl);

  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (!isLocalOrigin(origin)) return normalize(origin);
  }

  return PRODUCTION_FALLBACK_URL;
}

/**
 * Verilen path'i public app URL ile birleştirir.
 * Örnek: `buildPublicUrl('/onboarding')` → `https://www.bilgimezun.com.tr/onboarding`
 */
export function buildPublicUrl(path: string): string {
  const base = getPublicAppUrl();
  if (!path) return base;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
