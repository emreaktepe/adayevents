import React, { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

const Layout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === '/';
  const isFullBleed = ['/', '/markalar', '/etkinlikler', '/dijital-pazar', '/admin', '/panel', '/markalarim', '/marka-basvur', '/uyelik', '/onay-bekliyor', '/giris', '/kayit'].some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
  );

  useEffect(() => {
    if (location.pathname === '/reset-password') return;
    const hash = window.location.hash?.substring(1) || '';
    const params = new URLSearchParams(hash);
    if (params.get('type') === 'recovery' && params.get('access_token')) {
      navigate(`/reset-password${location.search}${window.location.hash}`, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  return (
    <div className="flex flex-col min-h-screen bg-aday-cream">
      <Header />
      <main className={`flex-grow ${isFullBleed || isHomePage ? '' : 'container-responsive py-6'}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
