import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useDuesStatus } from '../../hooks/useDuesStatus';
import { useAuthStore } from '../../store/authStore';
import PaymentWarning from '../dues/PaymentWarning';

interface DuesProtectedRouteProps {
  children: React.ReactNode;
}

const DuesProtectedRoute: React.FC<DuesProtectedRouteProps> = ({ children }) => {
  const { user, userRole } = useAuthStore();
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // İzin verilen sayfalar (pasif kullanıcılar için)
  const allowedPaths = [
    '/profile',
    '/profile-edit',
    '/alumni-profile',
    '/auth/logout'
  ];

  const isAllowedPath = allowedPaths.some(path => 
    location.pathname.startsWith(path)
  );

  // Dashboard'a erişim var, sadece PaymentWarning göster (AlumniDashboard içinde zaten gösteriliyor)
  // DuesProtectedRoute sadece diğer sayfalar için kısıtlama yapacak
  
  // Dashboard sayfası ise, normal erişim ver (PaymentWarning AlumniDashboard içinde gösteriliyor)
  if (location.pathname.startsWith('/dashboard')) {
    return <>{children}</>;
  }

  // Diğer sayfalar için aidat kontrolü
  const hasAccessRestriction = duesInfo.hasAccessRestriction || duesInfo.hasOverduePayment || !duesInfo.isActive;

  // Erişimi kısıtlı kullanıcı ve izin verilmeyen sayfada ise profil sayfasına yönlendir
  if (hasAccessRestriction && !isAllowedPath) {
    return <Navigate to="/profile" replace />;
  }

  // Erişimi kısıtlı kullanıcı için uyarı göster (dashboard hariç diğer sayfalar için)
  if (hasAccessRestriction) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <PaymentWarning 
            duesInfo={duesInfo} 
            onPaymentConfirmed={refreshDuesStatus}
          />
          
          {/* Sadece profil sayfalarına erişim */}
          {isAllowedPath ? (
            <div className="bg-white rounded-lg shadow">
              {children}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="max-w-md mx-auto">
                <div className="mb-6">
                  <div className="mx-auto h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                    <span className="text-3xl">⛔</span>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Erişim Kısıtlı
                  </h2>
                  <p className="text-gray-600 mb-4">
                    Aidat borcunuz nedeniyle aşağıdaki sayfalara erişiminiz kısıtlanmıştır:
                  </p>
                  <ul className="text-gray-600 mb-6 list-disc list-inside space-y-1">
                    <li>Alumni dizini</li>
                    <li>İş ilanları</li>
                    <li>Etkinlikler</li>
                    <li>Forum</li>
                  </ul>
                  <p className="text-gray-600 mb-6">
                    Lütfen ödemenizi yapın ve sistem yöneticilerinin onayını bekleyin.
                  </p>
                </div>
                
                <div className="space-y-3">
                  <button
                    onClick={() => window.location.href = '/profile'}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
                  >
                    Profil Sayfasına Git
                  </button>
                  <p className="text-sm text-gray-500">
                    Profil sayfanızdan ödeme işlemlerinizi gerçekleştirebilirsiniz.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Aktif kullanıcı, normal erişim
  return <>{children}</>;
};

export default DuesProtectedRoute;
