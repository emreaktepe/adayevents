import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import {
  navigationVisibilityService,
  resolveAudience,
  isPageVisible,
  isPageVisibleInMenu,
  isPathVisible,
  isMemberVisible,
  buildDefaultMatrix,
} from '../services/navigationVisibilityService';
import type { NavigationAudience, NavigationPage, VisibilityMatrix } from '../types/navigationVisibility';
import { MEMBER_AUDIENCES } from '../types/navigationVisibility';

interface NavigationVisibilityContextValue {
  pages: NavigationPage[];
  matrix: VisibilityMatrix;
  loading: boolean;
  audience: NavigationAudience;
  isPageVisible: (pageKey: string) => boolean;
  isPageVisibleInMenu: (pageKey: string) => boolean;
  isPathVisible: (pathname: string) => boolean;
  isMemberVisible: (pageKey: string) => boolean;
  updateVisibility: (pageKey: string, audience: NavigationAudience, visible: boolean) => Promise<void>;
  updateMemberVisibility: (pageKey: string, visible: boolean) => Promise<void>;
  resetToDefaults: () => Promise<void>;
  refetch: () => Promise<void>;
}

const NavigationVisibilityContext = createContext<NavigationVisibilityContextValue | null>(null);

export const NavigationVisibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userRole } = useAuthStore();
  const [pages, setPages] = useState<NavigationPage[]>([]);
  const [matrix, setMatrix] = useState<VisibilityMatrix>(buildDefaultMatrix());
  const [loading, setLoading] = useState(true);

  const audience = useMemo(
    () => resolveAudience(!!user, userRole),
    [user, userRole]
  );

  const refetch = useCallback(async () => {
    try {
      const data = await navigationVisibilityService.fetchMatrix();
      setPages(data.pages);
      setMatrix(data.matrix);
    } catch (err) {
      console.error('Navigation visibility fetch failed:', err);
      setMatrix(buildDefaultMatrix());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const checkPageVisible = useCallback(
    (pageKey: string) => isPageVisible(pageKey, audience, matrix, userRole),
    [audience, matrix, userRole]
  );

  const checkPageVisibleInMenu = useCallback(
    (pageKey: string) => isPageVisibleInMenu(pageKey, !!user, audience, matrix, userRole),
    [user, audience, matrix, userRole]
  );

  const checkPathVisible = useCallback(
    (pathname: string) => isPathVisible(pathname, audience, matrix, userRole),
    [audience, matrix, userRole]
  );

  const checkMemberVisible = useCallback(
    (pageKey: string) => isMemberVisible(pageKey, matrix),
    [matrix]
  );

  const updateVisibility = useCallback(
    async (pageKey: string, aud: NavigationAudience, visible: boolean) => {
      await navigationVisibilityService.updateVisibility(pageKey, aud, visible);
      setMatrix((prev) => ({
        ...prev,
        [pageKey]: { ...prev[pageKey], [aud]: visible },
      }));
    },
    []
  );

  const updateMemberVisibility = useCallback(async (pageKey: string, visible: boolean) => {
    await navigationVisibilityService.updateMemberVisibility(pageKey, visible);
    setMatrix((prev) => ({
      ...prev,
      [pageKey]: {
        ...prev[pageKey],
        ...Object.fromEntries(MEMBER_AUDIENCES.map((aud) => [aud, visible])),
      },
    }));
  }, []);

  const resetToDefaults = useCallback(async () => {
    await navigationVisibilityService.resetToDefaults();
    await refetch();
  }, [refetch]);

  const value = useMemo(
    () => ({
      pages,
      matrix,
      loading,
      audience,
      isPageVisible: checkPageVisible,
      isPageVisibleInMenu: checkPageVisibleInMenu,
      isPathVisible: checkPathVisible,
      isMemberVisible: checkMemberVisible,
      updateVisibility,
      updateMemberVisibility,
      resetToDefaults,
      refetch,
    }),
    [
      pages,
      matrix,
      loading,
      audience,
      checkPageVisible,
      checkPageVisibleInMenu,
      checkPathVisible,
      checkMemberVisible,
      updateVisibility,
      updateMemberVisibility,
      resetToDefaults,
      refetch,
    ]
  );

  return (
    <NavigationVisibilityContext.Provider value={value}>
      {children}
    </NavigationVisibilityContext.Provider>
  );
};

export function useNavigationVisibility(): NavigationVisibilityContextValue {
  const ctx = useContext(NavigationVisibilityContext);
  if (!ctx) {
    throw new Error('useNavigationVisibility must be used within NavigationVisibilityProvider');
  }
  return ctx;
}

/** Safe hook for components that may render outside provider during SSR/tests */
export function useNavigationVisibilityOptional(): NavigationVisibilityContextValue | null {
  return useContext(NavigationVisibilityContext);
}
