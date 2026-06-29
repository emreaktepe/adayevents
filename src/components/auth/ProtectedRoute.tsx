import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { RefreshCw } from 'lucide-react';
import type { Member } from '../../types/member';

interface ProtectedRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
  requiresActiveMember?: boolean;
  requiresActiveUser?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  adminOnly = false,
  requiresActiveMember = false,
  requiresActiveUser = true,
}) => {
  const { user, profile, userRole, loading } = useAuth();
  const location = useLocation();
  const member = profile as Member | null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-aday-cream">
        <RefreshCw className="animate-spin h-8 w-8 text-aday-blue" />
      </div>
    );
  }

  if (requiresActiveUser !== false && !user) {
    return <Navigate to="/giris" state={{ from: location }} replace />;
  }

  if (adminOnly && userRole !== 'admin') {
    return <Navigate to="/403" replace />;
  }

  if (userRole === 'admin') return <>{children}</>;

  const membershipPaths = ['/uyelik', '/onay-bekliyor', '/membership-rejected'];
  const isMembershipPath = membershipPaths.includes(location.pathname);

  if (!member && !isMembershipPath) {
    return <Navigate to="/uyelik" replace />;
  }

  if (member) {
    if (member.onboarding_status !== 'completed' && location.pathname !== '/uyelik') {
      return <Navigate to="/uyelik" replace />;
    }
    if (member.admin_approval_status === 'pending' && location.pathname !== '/onay-bekliyor') {
      return <Navigate to="/onay-bekliyor" replace />;
    }
    if (member.admin_approval_status === 'rejected' && !['/membership-rejected', '/uyelik'].includes(location.pathname)) {
      return <Navigate to="/membership-rejected" replace />;
    }
    if (member.admin_approval_status === 'approved' && isMembershipPath) {
      return <Navigate to="/panel" replace />;
    }
  }

  if (requiresActiveMember && member?.admin_approval_status !== 'approved') {
    return <Navigate to="/onay-bekliyor" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
