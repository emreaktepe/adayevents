import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useDuesStatus } from '../../hooks/useDuesStatus';
import { useAuthStore } from '../../store/authStore';
import DuesBlockedView from '../dues/DuesBlockedView';

interface DuesProtectedRouteProps {
  children: React.ReactNode;
}

const DuesProtectedRoute: React.FC<DuesProtectedRouteProps> = ({ children }) => {
  const { userRole } = useAuthStore();
  const { duesInfo, loading, refreshDuesStatus } = useDuesStatus();
  const location = useLocation();

  // Admin ve moderatörler için aidat kontrolü yok
  if (userRole === 'admin' || userRole === 'moderator') {
    return <>{children}</>;
  }

  // Loading durumunda
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  // İzin verilen sayfalar (aidat ödememiş kullanıcılar için)
  const allowedPaths = [
    '/dashboard',
    '/profile',
    '/profile-edit',
    '/alumni-profile',
    '/auth/logout'
  ];

  const isAllowedPath = allowedPaths.some(path => 
    location.pathname.startsWith(path)
  );

  // Aidat kontrolü
  const hasAccessRestriction = duesInfo.hasAccessRestriction || duesInfo.hasOverduePayment || !duesInfo.currentYearPaid;

  // Erişimi kısıtlı kullanıcı
  if (hasAccessRestriction) {
    // İzin verilen sayfalar için normal erişim (dashboard, profil vb.)
    if (isAllowedPath) {
      return <>{children}</>;
    }
    
    // Diğer tüm sayfalar için tam ekran engelleme görünümü
    return (
      <DuesBlockedView 
        duesInfo={duesInfo} 
        onPaymentConfirmed={refreshDuesStatus}
      />
    );
  }

  // Aktif kullanıcı (aidat ödenmiş), normal erişim
  return <>{children}</>;
};

export default DuesProtectedRoute;
