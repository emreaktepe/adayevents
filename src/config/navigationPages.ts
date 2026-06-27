import type { NavigationPageConfig } from '../types/navigationVisibility';

/** Header navigasyon sayfaları — tek kaynak */
export const NAVIGATION_PAGE_CONFIGS: NavigationPageConfig[] = [
  { key: 'home', label: 'Ana Sayfa', path: '/', icon: 'Home', matchPrefix: false },
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'User', matchPrefix: true, requiresAuth: true },
  { key: 'news', label: 'Haberler', path: '/news', icon: 'Newspaper', matchPrefix: true },
  { key: 'events', label: 'Etkinlikler', path: '/events', icon: 'Calendar', matchPrefix: true },
  { key: 'bilgili-markalar', label: 'Bilgili Markalar', path: '/bilgili-markalar', icon: 'Store', matchPrefix: true },
  { key: 'bilgi-arsiv', label: 'Bilgi Arşiv', path: '/bilgi-arsiv', icon: 'Archive', matchPrefix: false },
  { key: 'alumni', label: 'Mezunlar', path: '/alumni', icon: 'Users', matchPrefix: true, requiresAuth: true },
  { key: 'jobs', label: 'Kariyer', path: '/jobs', icon: 'Briefcase', matchPrefix: true, requiresAuth: true },
  { key: 'forum', label: 'Forum', path: '/forum', icon: 'MessageSquare', matchPrefix: true, requiresAuth: true },
  { key: 'about', label: 'Hakkımızda', path: '/kurumsal/hakkimizda', icon: 'Info', matchPrefix: false },
];

/** Matris kontrolü dışında bırakılan path'ler (auth/sistem sayfaları) */
export const VISIBILITY_GUARD_EXEMPT_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/email-verification',
  '/auth',
  '/email-verified',
  '/onboarding',
  '/pending-approval',
  '/membership-rejected',
  '/admin',
  '/moderation',
  '/403',
  '/404',
  '/debug',
  '/about',
  '/podcasts',
];

export function isVisibilityGuardExempt(pathname: string): boolean {
  return VISIBILITY_GUARD_EXEMPT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function resolvePageKey(pathname: string): string | null {
  const normalized = pathname.endsWith('/') && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;

  // Exact match first
  const exact = NAVIGATION_PAGE_CONFIGS.find((p) => p.path === normalized);
  if (exact) return exact.key;

  // Prefix match (longest path wins)
  const prefixMatches = NAVIGATION_PAGE_CONFIGS
    .filter((p) => p.matchPrefix && p.path !== '/' && normalized.startsWith(p.path))
    .sort((a, b) => b.path.length - a.path.length);

  return prefixMatches[0]?.key ?? null;
}

export function getPageConfigByKey(pageKey: string): NavigationPageConfig | undefined {
  return NAVIGATION_PAGE_CONFIGS.find((p) => p.key === pageKey);
}
