export type NavigationAudience = 'guest' | 'guest_menu' | 'admin' | 'moderator' | 'alumni' | 'student';

export const NAVIGATION_AUDIENCES: NavigationAudience[] = [
  'guest',
  'guest_menu',
  'admin',
  'moderator',
  'alumni',
  'student',
];

/** Giriş yapmış üye rolleri — tek sütundan senkron yönetilir */
export const MEMBER_AUDIENCES: NavigationAudience[] = ['moderator', 'alumni', 'student'];

export const NAVIGATION_AUDIENCE_LABELS: Record<NavigationAudience, string> = {
  guest: 'Misafir Sayfa',
  guest_menu: 'Misafir Menü',
  admin: 'Admin',
  moderator: 'Moderatör',
  alumni: 'Mezun',
  student: 'Öğrenci',
};

/** Admin paneli sütun tanımları */
export type NavigationAdminColumn =
  | { type: 'single'; audience: NavigationAudience; label: string; disabled?: boolean; hint?: string }
  | { type: 'member'; label: string; hint?: string };

export const NAVIGATION_ADMIN_COLUMNS: NavigationAdminColumn[] = [
  { type: 'single', audience: 'guest_menu', label: 'Misafir Menü', hint: 'Navbar\'da görünürlük' },
  { type: 'single', audience: 'guest', label: 'Misafir Sayfa', hint: 'Kapalıysa login\'e yönlendirilir' },
  { type: 'member', label: 'Giriş Yapmış', hint: 'Menü + sayfa erişimi (mezun, moderatör, öğrenci)' },
  { type: 'single', audience: 'admin', label: 'Admin', disabled: true, hint: 'Her zaman erişebilir' },
];

export interface NavigationPage {
  key: string;
  label: string;
  path: string;
  sort_order: number;
  match_prefix: boolean;
}

export interface NavigationVisibilityRow {
  page_key: string;
  audience: NavigationAudience;
  is_visible: boolean;
}

/** page_key -> audience -> is_visible */
export type VisibilityMatrix = Record<string, Record<NavigationAudience, boolean>>;

export interface NavigationPageConfig {
  key: string;
  label: string;
  path: string;
  icon: string;
  matchPrefix: boolean;
  requiresAuth?: boolean;
}
