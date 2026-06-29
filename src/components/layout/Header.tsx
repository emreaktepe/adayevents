import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, User, LogOut, Shield, Store, Calendar, Home, Mail, Newspaper, ShoppingBag } from 'lucide-react';
import Button from '../ui/Button';
import BrandStrip from '../aday/BrandStrip';
import AdayBadge from '../aday/AdayBadge';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useAuthStore } from '../../store/authStore';
import { NAV_ITEMS } from '../../config/navigationPages';
import { digitalMarketService } from '../../services/digitalMarketService';

const NAV_ICONS: Record<string, React.ElementType> = {
  home: Home,
  markalar: Store,
  etkinlikler: Calendar,
  blog: Newspaper,
  iletisim: Mail,
};

const Header: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { userRole, profile } = useAuthStore();
  const location = useLocation();
  const userMenuRef = useRef<HTMLDivElement>(null);
  const isAdmin = userRole === 'admin';
  const [marketLive, setMarketLive] = useState(false);

  useEffect(() => {
    digitalMarketService
      .getConfig()
      .then((cfg) => setMarketLive(cfg.is_live))
      .catch(() => setMarketLive(false));
  }, []);

  const showMarketLink = marketLive || isAdmin;

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      window.location.href = '/';
    }
  };

  return (
    <header className="bg-white border-b border-aday-ink/10 sticky top-0 z-50">
      <BrandStrip height="h-1" />
      <nav className="container-responsive flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 group">
          <AdayBadge size={40} className="transition-transform group-hover:-rotate-6" />
          <span className="font-display font-bold text-aday-ink hidden sm:block">A DAY Events</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.key] || Home;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.key}
                to={item.path}
                className={`relative flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  active ? 'text-aday-blue' : 'text-aday-ink/70 hover:text-aday-blue'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {active && (
                  <span className="absolute -bottom-[22px] left-0 right-0 h-0.5 rounded-full bg-aday-pink" />
                )}
              </Link>
            );
          })}
          {showMarketLink && (
            <Link
              to="/dijital-pazar"
              className={`relative flex items-center gap-1.5 text-sm font-medium transition-colors ${
                location.pathname === '/dijital-pazar' ? 'text-aday-blue' : 'text-aday-ink/70 hover:text-aday-blue'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Dijital Pazar
              {location.pathname === '/dijital-pazar' && (
                <span className="absolute -bottom-[22px] left-0 right-0 h-0.5 rounded-full bg-aday-pink" />
              )}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-aday-ink/10 hover:bg-aday-cream transition-colors"
              >
                <User className="w-4 h-4 text-aday-blue" />
                <span className="text-sm hidden sm:block">{(profile as { full_name?: string })?.full_name || 'Hesabım'}</span>
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-aday-ink/10 rounded-xl shadow-lg py-1 z-50">
                  {!isAdmin && (
                    <Link to="/panel" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-aday-cream" onClick={() => setUserMenuOpen(false)}>
                      <User className="w-4 h-4" /> Panel
                    </Link>
                  )}
                  {!isAdmin && (
                    <Link to="/markalarim" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-aday-cream" onClick={() => setUserMenuOpen(false)}>
                      <Store className="w-4 h-4" /> Markalarım
                    </Link>
                  )}
                  {isAdmin && (
                    <Link to="/admin" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-aday-cream" onClick={() => setUserMenuOpen(false)}>
                      <Shield className="w-4 h-4" /> Admin
                    </Link>
                  )}
                  <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-aday-cream w-full text-left text-red-600">
                    <LogOut className="w-4 h-4" /> Çıkış
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/giris" className="text-sm font-medium text-aday-ink/70 hover:text-aday-blue hidden sm:block">Giriş</Link>
              <Link to="/kayit">
                <Button size="sm" className="shadow-sticker-sm">Katıl</Button>
              </Link>
            </>
          )}
          <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="md:hidden border-t border-aday-ink/10 bg-white px-4 py-3 space-y-2">
          {NAV_ITEMS.map((item) => (
            <Link key={item.key} to={item.path} className="block py-2 text-sm font-medium" onClick={() => setMobileOpen(false)}>
              {item.label}
            </Link>
          ))}
          {showMarketLink && (
            <Link to="/dijital-pazar" className="block py-2 text-sm font-medium" onClick={() => setMobileOpen(false)}>
              Dijital Pazar
            </Link>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
