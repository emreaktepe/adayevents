import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useAuthStore } from '../../store/authStore';
import { useNavigationVisibility } from '../../hooks/useNavigationVisibility';
import { isVisibilityGuardExempt, resolvePageKey } from '../../config/navigationPages';

interface PageVisibilityGuardProps {
  children: React.ReactNode;
}

const PageVisibilityGuard: React.FC<PageVisibilityGuardProps> = ({ children }) => {
  const location = useLocation();
  const { isLoggingOut } = useAuth();
  const { user, userRole, isLoading: authLoading } = useAuthStore();
  const { isPathVisible, loading } = useNavigationVisibility();

  const pathname = location.pathname;

  if (loading || isLoggingOut || authLoading) {
    return <>{children}</>;
  }

  if (userRole === 'admin' || userRole === 'moderator') {
    return <>{children}</>;
  }

  // Paylaşılan profil linkleri — giriş yapmış üyeler dizin kapalı olsa da erişebilir
  if (user && pathname.startsWith('/alumni/view/')) {
    return <>{children}</>;
  }

  if (isVisibilityGuardExempt(pathname)) {
    return <>{children}</>;
  }

  const pageKey = resolvePageKey(pathname);
  if (!pageKey) {
    return <>{children}</>;
  }

  if (!isPathVisible(pathname)) {
    // Misafir: menüde gizli sayfaya doğrudan URL ile gelindiyse login'e yönlendir
    if (!user) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
    return <Navigate to="/403" replace />;
  }

  return <>{children}</>;
};

export default PageVisibilityGuard;
