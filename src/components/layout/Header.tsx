import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ChevronDown, User, Bell, LogOut, Shield, ExternalLink } from 'lucide-react';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

const publicNavigation = [
  { name: 'Ana Sayfa', href: '/' },
  { name: 'Haberler', href: '/news' },
  { name: 'Etkinlikler', href: '/events' },
  { name: 'Hakkımızda', href: '/about' },
];

const authenticatedNavigation = [
  { name: 'Ana Sayfa', href: '/' },
  { name: 'Haberler', href: '/news' },
  { name: 'Etkinlikler', href: '/events' },
  { name: 'Mezunlar', href: '/alumni' },
  { name: 'Kariyer', href: '/jobs' },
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
  
  const kurumsalRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Rol kontrolü
  const isAdmin = authStore.userRole === 'admin';
  const isModerator = authStore.userRole === 'moderator';
  const isAdminOrModerator = isAdmin || isModerator;

  // Pending approval kontrolü
  const isPendingApproval = profile && 
    profile.onboarding_status === 'completed' && 
    profile.admin_approval_status === 'pending' &&
    !isAdminOrModerator;
  
  // Dışarıya tıklandığında dropdown'ları kapat
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (kurumsalRef.current && !kurumsalRef.current.contains(event.target as Node)) {
        setKurumsalMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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
    <header className="bg-white/95 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Global">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 group">
              <div className="flex items-center transition-all duration-300 group-hover:scale-105">
                <div 
                  className="h-16 w-16 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold text-lg shadow-lg cursor-pointer hover:shadow-xl transition-all duration-200"
                  onClick={() => window.location.href = '/'}
                >
                  <img 
                    src="/logo.jpg" 
                    alt="Bilgi Alumni Logo" 
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                </div>
                <div className="ml-4">
                  <div className="text-xl font-bold text-gray-900 tracking-tight">
                    Bilgi Alumni
                  </div>
                  <div className="text-xs text-gray-500 font-medium">
                    Mezunlar Ağı
                  </div>
                </div>
              </div>
            </Link>
            <div className="hidden lg:ml-16 lg:flex lg:items-center lg:space-x-1">
              {!isPendingApproval && (user ? authenticatedNavigation : publicNavigation).map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="relative text-gray-600 hover:text-gray-900 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 hover:bg-gray-50 group"
                >
                  {item.name}
                  <span className="absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-blue-500 to-indigo-600 scale-x-0 group-hover:scale-x-100 transition-transform duration-200"></span>
                </Link>
              ))}
              
              {/* Kurumsal Dropdown - Minimalist */}
              <div 
                ref={kurumsalRef}
                className="relative"
                onMouseEnter={() => setKurumsalMenuOpen(true)}
                onMouseLeave={() => setKurumsalMenuOpen(false)}
              >
                <button
                  type="button"
                  className="flex items-center text-gray-600 hover:text-gray-900 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 hover:bg-gray-50 group"
                  onClick={() => {
                    setKurumsalMenuOpen(!kurumsalMenuOpen);
                  }}
                >
                  Kurumsal
                  <ChevronDown className={`ml-1 h-4 w-4 transition-transform duration-200 ${kurumsalMenuOpen ? 'rotate-180' : ''}`} />
                  <span className="absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-blue-500 to-indigo-600 scale-x-0 group-hover:scale-x-100 transition-transform duration-200"></span>
                </button>
                
                {kurumsalMenuOpen && (
                  <>
                    {/* Invisible bridge to prevent menu closing */}
                    <div className="absolute left-0 top-full w-64 h-3 z-10"></div>
                    <div className="absolute left-0 mt-3 w-64 rounded-xl shadow-xl py-2 bg-white border border-gray-100 z-10 backdrop-blur-sm">
                      <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                        Kurumsal Bilgiler
                      </div>
                      {kurumsal.map((item) => (
                        <Link
                          key={item.name}
                          to={item.href}
                          className="block px-4 py-3 text-sm text-gray-700 hover:text-gray-900 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200"
                          onClick={() => setKurumsalMenuOpen(false)}
                        >
                          {item.name}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {isPendingApproval && (
                <div className="flex items-center bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-lg px-4 py-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse mr-3"></div>
                  <span className="text-orange-700 text-sm font-medium">
                    Başvuru değerlendiriliyor
                  </span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center">
            {user ? (
              <div className="hidden lg:flex lg:items-center lg:space-x-4">
                <button
                  type="button"
                  className="relative p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200"
                >
                  <span className="sr-only">View notifications</span>
                  <Bell className="h-5 w-5" />
                  <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></span>
                </button>
                
                <div 
                  ref={userMenuRef}
                  className="relative"
                  onMouseEnter={() => setUserMenuOpen(true)}
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <button
                    type="button"
                    className="flex items-center space-x-3 bg-gray-50 hover:bg-gray-100 rounded-xl px-3 py-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                  >
                    <Avatar src={user.user_metadata?.avatar_url} name={user.user_metadata?.full_name || user.email} size="sm" />
                    <div className="hidden xl:block text-left">
                      <div className="text-sm font-medium text-gray-900 truncate max-w-32">
                        {user.user_metadata?.full_name || user.email}
                      </div>
                      <div className="text-xs text-gray-500">
                        {isAdmin ? 'Admin' : isModerator ? 'Moderator' : 'Alumni'}
                      </div>
                    </div>
                    <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  
                  {userMenuOpen && (
                    <>
                      {/* Invisible bridge to prevent menu closing */}
                      <div className="absolute right-0 top-full w-64 h-3 z-10"></div>
                      <div className="absolute right-0 mt-3 w-64 rounded-xl shadow-xl py-2 bg-white border border-gray-100 z-10 backdrop-blur-sm">
                      {isPendingApproval ? (
                        <>
                          <div className="px-4 py-3 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-100">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse mr-3"></div>
                              <div>
                                <div className="text-sm font-medium text-orange-800">Başvuru Durumu</div>
                                <div className="text-xs text-orange-600">Değerlendiriliyor</div>
                              </div>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="px-4 py-3 border-b border-gray-100">
                            <div className="flex items-center">
                              <Avatar src={user.user_metadata?.avatar_url} name={user.user_metadata?.full_name || user.email} size="md" />
                              <div className="ml-3">
                                <div className="text-sm font-medium text-gray-900">
                                  {user.user_metadata?.full_name || user.email}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {isAdmin ? 'Sistem Yöneticisi' : isModerator ? 'Moderatör' : 'Alumni Üyesi'}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Alumni Dashboard Link */}
                          <Link
                            to="/dashboard"
                            className="flex items-center px-4 py-3 text-sm text-gray-700 hover:text-gray-900 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <User className="mr-3 h-4 w-4 text-blue-500" />
                            <div>
                              <div className="font-medium">Dashboard</div>
                              <div className="text-xs text-gray-500">Profil ve ayarlar</div>
                            </div>
                          </Link>
                          
                          {/* Moderation Dashboard Link */}
                          {(isModerator || isAdmin) && (
                            <Link
                              to="/moderation"
                              className="flex items-center px-4 py-3 text-sm text-gray-700 hover:text-gray-900 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 transition-all duration-200"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <Shield className="mr-3 h-4 w-4 text-purple-500" />
                              <div>
                                <div className="font-medium">Moderasyon</div>
                                <div className="text-xs text-gray-500">İçerik yönetimi</div>
                              </div>
                            </Link>
                          )}
                          
                          {/* Admin Dashboard Link */}
                          {isAdmin && (
                            <Link
                              to="/admin"
                              className="flex items-center px-4 py-3 text-sm text-gray-700 hover:text-gray-900 hover:bg-gradient-to-r hover:from-red-50 hover:to-orange-50 transition-all duration-200"
                              onClick={() => setUserMenuOpen(false)}
                            >
                              <Shield className="mr-3 h-4 w-4 text-red-500" />
                              <div>
                                <div className="font-medium">Admin Panel</div>
                                <div className="text-xs text-gray-500">Sistem yönetimi</div>
                              </div>
                            </Link>
                          )}
                          
                          <div className="border-t border-gray-100 mt-2"></div>
                        </>
                      )}
                      <button
                        className="flex w-full items-center px-4 py-3 text-sm text-gray-700 hover:text-red-600 hover:bg-red-50 transition-all duration-200"
                        onClick={() => {
                          setUserMenuOpen(false);
                          handleLogout();
                        }}
                      >
                        <LogOut className="mr-3 h-4 w-4" />
                        <div>
                          <div className="font-medium">Çıkış Yap</div>
                          <div className="text-xs text-gray-500">Güvenli çıkış</div>
                        </div>
                      </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden lg:flex lg:items-center lg:space-x-3">
                <Link to="/login">
                  <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 rounded-lg transition-colors duration-200">
                    Giriş Yap
                  </button>
                </Link>
                <Link to="/register">
                  <button className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-medium rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
                    Kayıt Ol
                  </button>
                </Link>
              </div>
            )}
            
            <div className="flex lg:hidden">
              <button
                type="button"
                className="inline-flex items-center justify-center p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200"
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
      
      {/* Mobile menu - Modern Overlay */}
      {mobileMenuOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden" 
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed top-0 right-0 w-80 h-full bg-white shadow-2xl z-50 lg:hidden transform transition-transform duration-300">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div className="flex items-center">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold">
                  BÜ
                </div>
                <div className="ml-3">
                  <div className="text-lg font-bold text-gray-900">Bilgi Alumni</div>
                  <div className="text-xs text-gray-500">Mobil Menü</div>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex flex-col h-full">
              {user && (
                <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100">
                  <div className="flex items-center">
                    <Avatar src={user.user_metadata?.avatar_url} name={user.user_metadata?.full_name || user.email} size="md" />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">
                        {user.user_metadata?.full_name || user.email}
                      </div>
                      <div className="text-xs text-gray-500">
                        {isAdmin ? 'Sistem Yöneticisi' : isModerator ? 'Moderatör' : 'Alumni Üyesi'}
                      </div>
                    </div>
                  </div>
                  {isPendingApproval && (
                    <div className="mt-3 flex items-center bg-white/50 rounded-lg px-3 py-2">
                      <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse mr-2"></div>
                      <span className="text-xs text-orange-700 font-medium">
                        Başvuru değerlendiriliyor
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex-1 overflow-y-auto">
                <div className="p-6 space-y-2">
                  {!isPendingApproval && (user ? authenticatedNavigation : publicNavigation).map((item) => (
                    <Link
                      key={item.name}
                      to={item.href}
                      className="flex items-center px-4 py-3 text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-xl transition-all duration-200"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  ))}
                  
                  {/* Kurumsal Mobile Menu */}
                  <div className="pt-4">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 pb-2">
                      Kurumsal
                    </div>
                    {kurumsal.slice(0, 5).map((item) => (
                      <Link
                        key={item.name}
                        to={item.href}
                        className="flex items-center px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-all duration-200"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>

                {user && !isPendingApproval && (
                  <div className="border-t border-gray-100 p-6 space-y-2">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider pb-2">
                      Dashboard
                    </div>
                    <Link
                      to="/dashboard"
                      className="flex items-center px-4 py-3 text-gray-700 hover:text-gray-900 hover:bg-blue-50 rounded-xl transition-all duration-200"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <User className="mr-3 h-5 w-5 text-blue-500" />
                      <div>
                        <div className="font-medium">Alumni Dashboard</div>
                        <div className="text-xs text-gray-500">Profil ve ayarlar</div>
                      </div>
                    </Link>
                    
                    {(isModerator || isAdmin) && (
                      <Link
                        to="/moderation"
                        className="flex items-center px-4 py-3 text-gray-700 hover:text-gray-900 hover:bg-purple-50 rounded-xl transition-all duration-200"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Shield className="mr-3 h-5 w-5 text-purple-500" />
                        <div>
                          <div className="font-medium">Moderasyon</div>
                          <div className="text-xs text-gray-500">İçerik yönetimi</div>
                        </div>
                      </Link>
                    )}
                    
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center px-4 py-3 text-gray-700 hover:text-gray-900 hover:bg-red-50 rounded-xl transition-all duration-200"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Shield className="mr-3 h-5 w-5 text-red-500" />
                        <div>
                          <div className="font-medium">Admin Panel</div>
                          <div className="text-xs text-gray-500">Sistem yönetimi</div>
                        </div>
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 p-6">
                {user ? (
                  <button
                    className="flex w-full items-center px-4 py-3 text-gray-700 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                  >
                    <LogOut className="mr-3 h-5 w-5" />
                    <div>
                      <div className="font-medium">Çıkış Yap</div>
                      <div className="text-xs text-gray-500">Güvenli çıkış</div>
                    </div>
                  </button>
                ) : (
                  <div className="space-y-3">
                    <Link
                      to="/login"
                      className="block w-full text-center px-4 py-3 text-gray-600 hover:text-gray-900 border border-gray-200 hover:border-gray-300 rounded-xl transition-all duration-200"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Giriş Yap
                    </Link>
                    <Link
                      to="/register"
                      className="block w-full text-center px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all duration-200"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Kayıt Ol
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
};

export default Header;