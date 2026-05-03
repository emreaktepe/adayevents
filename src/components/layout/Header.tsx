import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, User, LogOut, Shield, Home, Newspaper, Calendar, Users, Briefcase, MessageSquare, Info, BookOpen } from 'lucide-react';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useAuthStore } from '../../store/authStore';

const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout, profile } = useAuth();
  const authStore = useAuthStore();
  const location = useLocation();
  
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

  // Navigation items - Dashboard sadece login olmuş kullanıcılara gösterilecek
  const navigation = [
    { name: 'Ana Sayfa', href: '/', icon: Home },
    ...(user ? [{ name: 'Dashboard', href: getDashboardLink(), icon: User }] : []),
    { name: 'Haberler', href: '/news', icon: Newspaper },
    { name: 'Etkinlikler', href: '/events', icon: Calendar },
    { name: 'Mezunlar', href: '/alumni', icon: Users },
    { name: 'Kariyer', href: '/jobs', icon: Briefcase },
    { name: 'Forum', href: '/forum', icon: MessageSquare },
    { name: 'Hakkımızda', href: '/kurumsal/hakkimizda', icon: Info },
  ];

  // Dashboard link rolüne göre belirlenir
  function getDashboardLink() {
    if (isAdmin) return '/admin';
    if (isModerator) return '/moderation';
    return '/dashboard';
  }

  // Dashboard links based on role
  const getDashboardLinks = () => {
    const links = [];
    
    if (user) {
      links.push({
        name: 'Dashboard',
        href: '/dashboard',
        icon: User,
        description: 'Profil ve ayarlar'
      });
    }

    if (isModerator) {
      links.push({
        name: 'Moderasyon',
        href: '/moderation',
        icon: Shield,
        description: 'İçerik yönetimi',
        color: 'text-purple-500'
      });
    }

    if (isAdmin) {
      links.push({
        name: 'Admin Panel',
        href: '/admin',
        icon: Shield,
        description: 'Sistem yönetimi',
        color: 'text-red-500'
      });
    }

    return links;
  };

  // Dışarıya tıklandığında dropdown'ları kapat
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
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
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = '/';
    }
  };

  const isActiveLink = (href: string) => {
    return location.pathname === href;
  };

  return (
    <header className="bg-[#E30613] sticky top-0 z-50 shadow-lg">
      <nav className="container-responsive">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="bg-white rounded-xl p-1.5 shadow-md group-hover:shadow-lg transition-all duration-300">
                <img 
                  src="/logolar/logobeyaz.jpeg" 
                  alt="Bilgi Üniversitesi Mezunlar Derneği" 
                  className="h-9 w-9 object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <div className="text-lg font-bold text-white">
                  <span className="text-white/70">#</span>Bilgi<span className="font-normal">mezun</span>
                </div>
                <div className="text-xs text-white/80">Mezunlar Ağı</div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex lg:items-center lg:space-x-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    isActiveLink(item.href)
                      ? 'bg-white/20 text-white'
                      : 'text-white/90 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {item.name}
                </Link>
              );
            })}

          </div>

          {/* Right Side */}
          <div className="flex items-center space-x-4">
            {user ? (
              /* User Menu */
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <Avatar 
                    src={profile?.profile_photo} 
                    alt={profile?.first_name || 'User'} 
                    size="sm"
                  />
                  <div className="hidden sm:block text-left">
                    <div className="text-sm font-medium text-white">
                      {profile?.first_name || 'Kullanıcı'}
                    </div>
                    <div className="text-xs text-white/70">
                      {isAdmin ? 'Admin' : isModerator ? 'Moderatör' : 'Üye'}
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-white/70" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    {/* User Info */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <div className="flex items-center space-x-3">
                        <Avatar 
                          src={profile?.profile_photo} 
                          alt={profile?.first_name || 'User'} 
                          size="md"
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {profile?.first_name} {profile?.last_name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {profile?.email}
                          </div>
                          {isPendingApproval && (
                            <div className="flex items-center mt-1">
                              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse mr-2"></div>
                              <span className="text-xs text-orange-600 font-medium">
                                Onay Bekliyor
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Dashboard Links */}
                    <div className="py-2">
                      {getDashboardLinks().map((link) => {
                        const Icon = link.icon;
                        return (
                          <Link
                            key={link.name}
                            to={link.href}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <Icon className={`h-4 w-4 mr-3 ${link.color || 'text-blue-500'}`} />
                            <div>
                              <div className="font-medium">{link.name}</div>
                              <div className="text-xs text-gray-500">{link.description}</div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {/* Kaynaklar */}
                    <div className="border-t border-gray-100 py-2">
                      <Link
                        to="/kurumsal/mezun-el-kitabi"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-red-50 hover:text-[#E30613] transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <BookOpen className="h-4 w-4 mr-3 text-[#E30613]" />
                        <div>
                          <div className="font-medium">Mezun El Kitabı</div>
                          <div className="text-xs text-gray-500">Kurumsal rehberi görüntüle</div>
                        </div>
                      </Link>
                    </div>

                    {/* Logout */}
                    <div className="border-t border-gray-100 pt-2">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Çıkış Yap
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Login/Register Buttons */
              <div className="flex items-center space-x-3">
                <Link to="/login">
                  <Button variant="outline" size="sm" className="border-white text-white hover:bg-white hover:text-[#E30613]">
                    Giriş Yap
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" className="bg-white text-[#E30613] hover:bg-red-50">
                    Kayıt Ol
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/20 bg-[#C00510]">
            <div className="px-4 py-4 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                      isActiveLink(item.href)
                        ? 'bg-white/20 text-white'
                        : 'text-white/90 hover:text-white hover:bg-white/10'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon className="h-4 w-4 mr-3" />
                    {item.name}
                  </Link>
                );
              })}

              {/* Mobile Kaynaklar - Mezun El Kitabı (herkese açık) */}
              <div className="pt-2 border-t border-white/20">
                <div className="text-xs font-semibold text-white/70 uppercase tracking-wider px-3 py-2">
                  Kaynaklar
                </div>
                <Link
                  to="/kurumsal/mezun-el-kitabi"
                  className="flex items-center px-6 py-2 text-sm text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <BookOpen className="h-4 w-4 mr-3 text-white/70" />
                  <div>
                    <div className="font-medium">Mezun El Kitabı</div>
                    <div className="text-xs text-white/60">Kurumsal rehberi görüntüle</div>
                  </div>
                </Link>
              </div>

              {/* Mobile Dashboard Links */}
              {user && (
                <div className="pt-2 border-t border-white/20">
                  <div className="text-xs font-semibold text-white/70 uppercase tracking-wider px-3 py-2">
                    Dashboard
                  </div>
                  {getDashboardLinks().map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.name}
                        to={link.href}
                        className="flex items-center px-6 py-2 text-sm text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Icon className="h-4 w-4 mr-3 text-white/70" />
                        <div>
                          <div className="font-medium">{link.name}</div>
                          <div className="text-xs text-white/60">{link.description}</div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Mobile Logout */}
              {user && (
                <div className="pt-2 border-t border-white/20">
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center w-full px-6 py-2 text-sm text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <LogOut className="h-4 w-4 mr-3" />
                    Çıkış Yap
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;