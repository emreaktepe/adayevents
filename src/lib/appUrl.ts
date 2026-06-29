const PRODUCTION_FALLBACK_URL = 'https://www.adayevents.com.tr';

const LOCAL_URL_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|172\.(1[6-9]|2\d|3[0-1])\.|192\.168\.|\[?::1\]?)(:|\/|$)/i;

function isLocalOrigin(origin: string): boolean {
  return LOCAL_URL_PATTERN.test(origin);
}

function normalize(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getPublicAppUrl(): string {
  const envUrl = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim();
  if (envUrl) return normalize(envUrl);

  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (!isLocalOrigin(origin)) return normalize(origin);
  }

  return PRODUCTION_FALLBACK_URL;
}

export function buildPublicUrl(path: string): string {
  const base = getPublicAppUrl();
  if (!path) return base;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
