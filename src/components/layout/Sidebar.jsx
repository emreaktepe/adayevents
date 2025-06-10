import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';

const Sidebar = () => {
  const location = useLocation();
  const { user, profile, userRole } = useAuth();

  // Pending approval kontrolü
  const isAdmin = userRole === 'admin' || userRole === 'moderator';
  const isPendingApproval = profile && 
    profile.onboarding_status === 'completed' && 
    profile.admin_approval_status === 'pending' &&
    !isAdmin;

  const isActive = (path) => {
    return location.pathname === path;
  };

  const navItems = [
    { path: '/dashboard', icon: 'fas fa-home', label: 'Dashboard' },
    { path: '/profile', icon: 'fas fa-user', label: 'Profile' },
    { path: '/alumni', icon: 'fas fa-users', label: 'Alumni Directory' },
    { path: '/events', icon: 'fas fa-calendar', label: 'Events' },
    { path: '/career', icon: 'fas fa-briefcase', label: 'Career Center' },
    { path: '/news', icon: 'fas fa-newspaper', label: 'News' },
    { path: '/messages', icon: 'fas fa-envelope', label: 'Messages' },
    { path: '/settings', icon: 'fas fa-cog', label: 'Settings' },
  ];

  return (
    <aside className="bg-white shadow-md h-screen w-64 fixed left-0 top-0">
      {/* User Profile Section */}
      <div className="p-6 border-b">
        <div className="flex items-center space-x-4">
          <img
            src={user?.avatar_url || '/default-avatar.png'}
            alt={user?.name}
            className="w-12 h-12 rounded-full"
          />
          <div>
            <h3 className="font-semibold text-gray-900">{user?.name}</h3>
            <p className="text-sm text-gray-500">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="p-4">
        <ul className="space-y-2">
          {isPendingApproval ? (
            <li>
              <div className="px-4 py-3 rounded-md bg-orange-50 border border-orange-200">
                <div className="flex items-center space-x-3">
                  <i className="fas fa-clock text-orange-500 w-5"></i>
                  <div>
                    <div className="text-sm font-medium text-orange-800">Başvuru Durumu</div>
                    <div className="text-xs text-orange-600">Değerlendiriliyor</div>
                  </div>
                </div>
              </div>
            </li>
          ) : (
            navItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-md transition-colors ${
                    isActive(item.path)
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <i className={`${item.icon} w-5`}></i>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))
          )}
        </ul>
      </nav>

      {/* Quick Actions */}
      {!isPendingApproval && (
        <div className="p-4 border-t">
          <h4 className="text-sm font-semibold text-gray-500 mb-3">Quick Actions</h4>
          <div className="space-y-2">
            <button
              onClick={() => window.open('/post-job', '_blank')}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-md text-gray-600 hover:bg-gray-50"
            >
              <i className="fas fa-plus-circle w-5"></i>
              <span>Post a Job</span>
            </button>
            <button
              onClick={() => window.open('/create-event', '_blank')}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-md text-gray-600 hover:bg-gray-50"
            >
              <i className="fas fa-calendar-plus w-5"></i>
              <span>Create Event</span>
            </button>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="p-4 border-t mt-auto">
        {isPendingApproval ? (
          <div className="text-center py-4">
            <i className="fas fa-hourglass-half text-orange-500 text-2xl mb-2"></i>
            <p className="text-sm text-orange-600 font-medium">Başvurunuz İnceleniyor</p>
            <p className="text-xs text-gray-500 mt-1">Onay sürecini bekleyiniz</p>
          </div>
        ) : (
          <Link
            to="/help"
            className="flex items-center space-x-3 px-4 py-3 rounded-md text-gray-600 hover:bg-gray-50"
          >
            <i className="fas fa-question-circle w-5"></i>
            <span>Help & Support</span>
          </Link>
        )}
      </div>
    </aside>
  );
};

export default Sidebar; 