import { supabase } from '../lib/supabase';
import { NAVIGATION_PAGE_CONFIGS, resolvePageKey } from '../config/navigationPages';
import type {
  NavigationAudience,
  NavigationPage,
  NavigationVisibilityRow,
  VisibilityMatrix,
} from '../types/navigationVisibility';
import { NAVIGATION_AUDIENCES, MEMBER_AUDIENCES } from '../types/navigationVisibility';

export { resolvePageKey };

export function buildDefaultMatrix(): VisibilityMatrix {
  const matrix: VisibilityMatrix = {};
  for (const page of NAVIGATION_PAGE_CONFIGS) {
    const guestPageVisible =
      page.key !== 'dashboard' && page.key !== 'alumni' && page.key !== 'jobs' && page.key !== 'forum';
    matrix[page.key] = {
      guest: guestPageVisible,
      guest_menu: true,
      admin: true,
      moderator: true,
      alumni: true,
      student: true,
    };
  }
  return matrix;
}

function mergePagesWithConfig(dbPages: NavigationPage[]): NavigationPage[] {
  const merged = [...dbPages];
  const existingKeys = new Set(dbPages.map((p) => p.key));

  NAVIGATION_PAGE_CONFIGS.forEach((config, index) => {
    if (!existingKeys.has(config.key)) {
      merged.push({
        key: config.key,
        label: config.label,
        path: config.path,
        sort_order: index + 1,
        match_prefix: config.matchPrefix,
      });
    }
  });

  return merged.sort((a, b) => a.sort_order - b.sort_order);
}

function rowsToMatrix(
  pages: NavigationPage[],
  rows: NavigationVisibilityRow[]
): VisibilityMatrix {
  const matrix: VisibilityMatrix = {};
  for (const page of pages) {
    matrix[page.key] = {} as Record<NavigationAudience, boolean>;
    for (const audience of NAVIGATION_AUDIENCES) {
      const row = rows.find((r) => r.page_key === page.key && r.audience === audience);
      matrix[page.key][audience] = row?.is_visible ?? true;
    }
  }
  return matrix;
}

export const navigationVisibilityService = {
  async fetchMatrix(): Promise<{ pages: NavigationPage[]; matrix: VisibilityMatrix }> {
    const [pagesRes, visRes] = await Promise.all([
      supabase
        .from('site_navigation_pages')
        .select('*')
        .order('sort_order'),
      supabase
        .from('site_navigation_visibility')
        .select('page_key, audience, is_visible'),
    ]);

    if (pagesRes.error) throw pagesRes.error;
    if (visRes.error) throw visRes.error;

    const dbPages = (pagesRes.data ?? []) as NavigationPage[];
    const rows = (visRes.data ?? []) as NavigationVisibilityRow[];

    if (dbPages.length === 0) {
      const fallbackPages: NavigationPage[] = NAVIGATION_PAGE_CONFIGS.map((p, i) => ({
        key: p.key,
        label: p.label,
        path: p.path,
        sort_order: i + 1,
        match_prefix: p.matchPrefix,
      }));
      return { pages: fallbackPages, matrix: buildDefaultMatrix() };
    }

    const pages = mergePagesWithConfig(dbPages);
    const defaultMatrix = buildDefaultMatrix();
    const matrix = rowsToMatrix(pages, rows);

    for (const page of pages) {
      if (!dbPages.some((p) => p.key === page.key)) {
        matrix[page.key] = defaultMatrix[page.key] ?? matrix[page.key];
      }
    }

    return { pages, matrix };
  },

  async updateVisibility(
    pageKey: string,
    audience: NavigationAudience,
    isVisible: boolean
  ): Promise<void> {
    const { error } = await supabase.rpc('upsert_navigation_visibility', {
      p_page_key: pageKey,
      p_audience: audience,
      p_is_visible: isVisible,
    });
    if (error) throw error;
  },

  async updateMemberVisibility(pageKey: string, isVisible: boolean): Promise<void> {
    await Promise.all(
      MEMBER_AUDIENCES.map((audience) => this.updateVisibility(pageKey, audience, isVisible))
    );
  },

  async resetToDefaults(): Promise<void> {
    const { error } = await supabase.rpc('reset_navigation_visibility_defaults');
    if (error) throw error;
  },
};

export function resolveAudience(
  isLoggedIn: boolean,
  userRole: string | null
): NavigationAudience {
  if (!isLoggedIn) return 'guest';
  return (userRole ?? 'alumni') as NavigationAudience;
}

/** Giriş yapmış üyeler için birleşik gör (
moderator + alumni + student senkron) görünürlük */
export function isMemberVisible(pageKey: string, matrix: VisibilityMatrix): boolean {
  return MEMBER_AUDIENCES.every((audience) => matrix[pageKey]?.[audience] ?? true);
}

export function isPageVisible(
  pageKey: string,
  audience: NavigationAudience,
  matrix: VisibilityMatrix,
  userRole: string | null
): boolean {
  if (userRole === 'admin') return true;
  if (audience === 'guest') {
    return matrix[pageKey]?.guest ?? true;
  }
  if (MEMBER_AUDIENCES.includes(audience)) {
    return isMemberVisible(pageKey, matrix);
  }
  return matrix[pageKey]?.[audience] ?? true;
}

/** Menü görünürlüğü — misafirler guest_menu, üyeler birleşik matristen */
export function isPageVisibleInMenu(
  pageKey: string,
  isLoggedIn: boolean,
  audience: NavigationAudience,
  matrix: VisibilityMatrix,
  userRole: string | null
): boolean {
  if (userRole === 'admin') return true;
  if (!isLoggedIn) {
    return matrix[pageKey]?.guest_menu ?? true;
  }
  if (MEMBER_AUDIENCES.includes(audience)) {
    return isMemberVisible(pageKey, matrix);
  }
  return matrix[pageKey]?.[audience] ?? true;
}

export function isPathVisible(
  pathname: string,
  audience: NavigationAudience,
  matrix: VisibilityMatrix,
  userRole: string | null
): boolean {
  const pageKey = resolvePageKey(pathname);
  if (!pageKey) return true;
  return isPageVisible(pageKey, audience, matrix, userRole);
}
