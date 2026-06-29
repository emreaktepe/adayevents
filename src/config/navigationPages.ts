/** A DAY platform navigation */
export const NAV_ITEMS = [
  { key: 'home', label: 'Ana Sayfa', path: '/' },
  { key: 'markalar', label: 'Markalar', path: '/markalar' },
  { key: 'etkinlikler', label: 'Etkinlikler', path: '/etkinlikler' },
  { key: 'blog', label: 'Blog', path: '/blog' },
  { key: 'iletisim', label: 'İletişim', path: '/iletisim' },
];

export const AUTH_ONBOARDING_REDIRECT_EXEMPT_PREFIXES = [
  '/uyelik',
  '/onay-bekliyor',
  '/membership-rejected',
  '/forgot-password',
  '/reset-password',
  '/login',
  '/register',
  '/kayit',
  '/giris',
  '/email-verification',
  '/auth',
  '/email-verified',
  '/iletisim',
];

export function isAuthOnboardingRedirectExempt(pathname: string): boolean {
  return AUTH_ONBOARDING_REDIRECT_EXEMPT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
