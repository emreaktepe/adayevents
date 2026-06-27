import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { RefreshCw } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
  moderatorAccess?: boolean;
  requiresActiveUser?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  adminOnly = false, 
  moderatorAccess = false,
  requiresActiveUser = true 
}) => {
  const { user, profile, userRole, loading } = useAuth();
  const location = useLocation();

  // Loading states
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <RefreshCw className="animate-spin h-8 w-8 text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  // No user - redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check for onboarding pages that should be accessible without alumni profile
  const onboardingPaths = ['/onboarding', '/pending-approval', '/membership-rejected', '/email-verified'];
  const isOnboardingPath = onboardingPaths.includes(location.pathname);
  
  // Auth-only paths that don't require profile checks
  const authOnlyPaths = ['/logout', '/auth'];

  // Skip alumni profile checks for admin and moderator users
  const isAdminOrModerator = ['admin', 'moderator'].includes(userRole || '');

  // Admin only access
  if (adminOnly && userRole !== 'admin') {
    return <Navigate to="/403" replace />;
  }

  // Moderator access
  if (moderatorAccess && !['admin', 'moderator'].includes(userRole || '')) {
    return <Navigate to="/403" replace />;
  }

  // If no alumni profile and not on onboarding path, redirect to onboarding (except for admin/moderator)
  if (!profile && !isOnboardingPath && !isAdminOrModerator && userRole === 'alumni') {
    return <Navigate to="/onboarding" replace />;
  }

  // If alumni profile exists, check status (skip for admin/moderator)
  if (profile && !isAdminOrModerator) {
    // Onboarding not completed - redirect to onboarding
    if (profile.onboarding_status === 'not_started' || 
        profile.onboarding_status === 'in_progress') {
      if (location.pathname !== '/onboarding') {
        return <Navigate to="/onboarding" replace />;
      }
    }

    // Onboarding completed but waiting for admin approval - STRICT CONTROL
    if (profile.onboarding_status === 'completed' && 
        profile.admin_approval_status === 'pending') {
      // Allow ONLY pending-approval page and auth-only paths
      if (location.pathname !== '/pending-approval' && 
          !authOnlyPaths.some(path => location.pathname.startsWith(path))) {
        return <Navigate to="/pending-approval" replace />;
      }
    }

    // Application rejected — allow re-application via onboarding form
    if (profile.admin_approval_status === 'rejected') {
      const rejectedAllowedPaths = ['/membership-rejected', '/onboarding'];
      if (!rejectedAllowedPaths.includes(location.pathname)) {
        return <Navigate to="/membership-rejected" replace />;
      }
    }

    // Approved but trying to access onboarding/pending pages
    if (profile.admin_approval_status === 'approved' && isOnboardingPath) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  // All checks passed - render children
  return <>{children}</>;
};

export default ProtectedRoute;
