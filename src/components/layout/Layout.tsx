import React, { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import SocialMediaWidget from '../ui/SocialMediaWidget';
import PageVisibilityGuard from '../auth/PageVisibilityGuard';

const Layout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === '/';

  // Şifre sıfırlama linki bazen redirect_to olmadan ana sayfaya düşer; hash'te token varsa /reset-password'e yönlendir
  useEffect(() => {
    if (location.pathname === '/reset-password') return;
    const hash = window.location.hash?.substring(1) || '';
    const params = new URLSearchParams(hash);
    if (params.get('type') === 'recovery' && params.get('access_token')) {
      navigate(`/reset-password${location.search}${window.location.hash}`, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className={`flex-grow ${isHomePage ? '' : 'container-responsive py-4 sm:py-6 lg:py-8'}`}>
        <PageVisibilityGuard>
          <Outlet />
        </PageVisibilityGuard>
      </main>
      <Footer />
      
      {/* Floating Social Media Widget */}
      <SocialMediaWidget />
    </div>
  );
};

export default Layout;
