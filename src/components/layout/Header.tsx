import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ChevronDown, User, Bell, LogOut, Shield, ExternalLink } from 'lucide-react';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

const publicNavigation = [
  { name: 'Ana Sayfa', href: '/' },
  { name: 'Hakkımızda', href: '/about' },
];

const authenticatedNavigation = [
  { name: 'Ana Sayfa', href: '/' },
  { name: 'Mezunlar', href: '/alumni' },
  { name: 'Etkinlikler', href: '/events' },
  { name: 'Kariyer', href: '/jobs' },
  { name: 'Haberler', href: '/news' },
  { name: 'Forum', href: '/forum' },
];

// Kurumsal dropdown menü
const kurumsal = [
  { name: 'Tarihçe', href: '/kurumsal/tarihce' },
  { name: 'Hakkımızda', href: '/kurumsal/hakkimizda' },
  { name: 'İdari Kurullar', href: '/kurumsal/idari-kurullar' },
  { name: 'Yönetim Kurulu', href: '/kurumsal/yonetim-kurulu' },
  { name: 'Denetim Kurulu', href: '/kurumsal/denetim-kurulu' },
  { name: 'Disiplin Kurulu', href: '/kurumsal/disiplin-kurulu' },
  { name: 'Komiteler', href: '/kurumsal/komiteler' },
  { name: 'Dernek Logosu', href: '/kurumsal/dernek-logosu' },
  { name: 'Aydınlatma Metni', href: '/kurumsal/aydinlatma-metni' },
];

const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [kurumsalMenuOpen, setKurumsalMenuOpen] = useState(false);
  const { user, logout, profile } = useAuth();
  const authStore = useAuthStore();

  // Rol kontrolü
  const isAdmin = authStore.userRole === 'admin';
  const isModerator = authStore.userRole === 'moderator';
  const isAdminOrModerator = isAdmin || isModerator;

  // Pending approval kontrolü
  const isPendingApproval = profile && 
    profile.onboarding_status === 'completed' && 
    profile.admin_approval_status === 'pending' &&
    !isAdminOrModerator;
  
  const handleLogout = async () => {
    console.log('Logout button clicked!');
    try {
      console.log('Calling logout function...');
      await logout();
      console.log('Logout function completed');
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = '/';
    }
  };

  return (
    <header className="bg-white shadow-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Global">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0">
              <div className="flex items-center">
                <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                  BÜ
                </div>
                <div className="ml-3 text-xl font-semibold text-gray-900">
                  Bilgi Alumni
                </div>
              </div>
            </Link>
            <div className="hidden md:ml-10 md:flex md:space-x-8">
              {!isPendingApproval && (user ? authenticatedNavigation : publicNavigation).map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium"
                >
                  {item.name}
                </Link>
              ))}
              
              {/* Kurumsal Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  className="flex items-center text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium"
                  onClick={() => {
                    setKurumsalMenuOpen(!kurumsalMenuOpen);
                  }}
                >
                  Kurumsal
                  <ChevronDown className="ml-1 h-4 w-4" />
                </button>
                
                {kurumsalMenuOpen && (
                  <div className="absolute left-0 mt-2 w-56 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 z-10">
                    {kurumsal.map((item) => (
                      <Link
                        key={item.name}
                        to={item.href}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setKurumsalMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {isPendingApproval && (
                <div className="text-orange-600 px-3 py-2 text-sm font-medium">
                  Başvurunuz değerlendiriliyor...
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center">
            {user ? (
              <div className="hidden md:flex md:items-center md:space-x-6">
                <button
                  type="button"
                  className="p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <span className="sr-only">View notifications</span>
                  <Bell className="h-6 w-6" />
                </button>
                
                <div className="relative">
                  <button
                    type="button"
                    className="flex items-center space-x-3 focus:outline-none"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                  >
                    <Avatar src={user.user_metadata?.avatar_url} name={user.user_metadata?.full_name || user.email} size="sm" />
                    <span className="text-sm font-medium text-gray-700">{user.user_metadata?.full_name || user.email}</span>
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  </button>
                  
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 z-10">
                      {isPendingApproval ? (
                        <>
                          <div className="px-4 py-2 text-sm text-orange-600 bg-orange-50">
                            Başvuru Durumu: Değerlendiriliyor
                          </div>
                          <div className="border-t border-gray-100"></div>
                        </>
                      ) : (
                        <>
                          {/* Alumni Dashboard Link */}
                          <Link
                            to="/dashboard"
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <User className="mr-3 h-4 w-4" />
                            Alumni Dashboard
                          </Link>
                          
                          {/* Moderation Dashboard Link (only for moderators and admins) */}
                          {(isModerator || isAdmin) && (
                            <Link
                              to="/moderation"
                              className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <Shield className="mr-3 h-4 w-4" />
                              Moderation Dashboard
                            </Link>
                          )}
                          
                          {/* Admin Dashboard Link (only for admins) */}
                          {isAdmin && (
                            <Link
                              to="/admin"
                              className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <User className="mr-3 h-4 w-4" />
                              Admin Panel
                            </Link>
                          )}
                        </>
                      )}
                      <button
                        className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => {
                          setUserMenuOpen(false);
                          handleLogout();
                        }}
                      >
                        <LogOut className="mr-3 h-4 w-4" />
                        Çıkış Yap
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden md:flex md:items-center md:space-x-4">
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Giriş Yap
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Kayıt Ol</Button>
                </Link>
              </div>
            )}
            
            <div className="flex md:hidden">
              <button
                type="button"
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <span className="sr-only">Open main menu</span>
                {mobileMenuOpen ? (
                  <X className="block h-6 w-6" aria-hidden="true" />
                ) : (
                  <Menu className="block h-6 w-6" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>
      
      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1">
            {!isPendingApproval && (user ? authenticatedNavigation : publicNavigation).map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
            {isPendingApproval && (
              <div className="block px-3 py-2 rounded-md text-base font-medium text-orange-600 bg-orange-50">
                Başvurunuz değerlendiriliyor...
              </div>
            )}
          </div>
          {user ? (
            <div className="pt-4 pb-3 border-t border-gray-200">
              <div className="flex items-center px-4">
                <div className="flex-shrink-0">
                  <Avatar src={user.user_metadata?.avatar_url} name={user.user_metadata?.full_name || user.email} size="md" />
                </div>
                <div className="ml-3">
                  <div className="text-base font-medium text-gray-800">{user.user_metadata?.full_name || user.email}</div>
                </div>
              </div>
              <div className="mt-3 space-y-1">
                {!isPendingApproval && (
                  <>
                    {/* Mobile Alumni Dashboard Link */}
                    <Link
                      to="/dashboard"
                      className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Alumni Dashboard
                    </Link>
                    
                    {/* Mobile Moderation Dashboard Link */}
                    {(isModerator || isAdmin) && (
                      <Link
                        to="/moderation"
                        className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Moderation Dashboard
                      </Link>
                    )}
                    
                    {/* Mobile Admin Dashboard Link */}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Admin Panel
                      </Link>
                    )}
                  </>
                )}
                <button
                  className="block w-full text-left px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                >
                  Çıkış Yap
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-4 pb-3 border-t border-gray-200">
              <div className="space-y-1">
                <Link
                  to="/login"
                  className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Giriş Yap
                </Link>
                <Link
                  to="/register"
                  className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Kayıt Ol
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;