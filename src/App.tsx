import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './hooks/useAuth.jsx';
import Layout from './components/layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/auth/ProtectedRoute';

const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-aday-cream">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-aday-blue" />
  </div>
);

const MarkaVitrini = lazy(() => import('./pages/brands/MarkaVitrini'));
const DigitalMarket = lazy(() => import('./pages/market/DigitalMarket'));
const BrandDetailPage = lazy(() => import('./pages/brands/BrandDetailPage'));
const BrandPopupApplication = lazy(() => import('./pages/brands/BrandPopupApplication'));
const BrandApplication = lazy(() => import('./pages/brands/BrandApplication'));
const BrandOwnerPanel = lazy(() => import('./pages/brands/BrandOwnerPanel'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const EventDetailPage = lazy(() => import('./pages/EventDetailPage'));
const Membership = lazy(() => import('./pages/onboarding/Membership'));
const MemberPanel = lazy(() => import('./pages/dashboard/MemberPanel'));
const AdminDashboard = lazy(() => import('./pages/dashboard/AdminDashboard'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const PendingApproval = lazy(() => import('./pages/status/PendingApproval'));
const MembershipRejected = lazy(() => import('./pages/status/MembershipRejected'));
const EmailVerified = lazy(() => import('./pages/auth/EmailVerified'));
const EmailVerification = lazy(() => import('./pages/auth/EmailVerification'));
const Forbidden = lazy(() => import('./pages/auth/Forbidden'));
const Iletisim = lazy(() => import('./pages/kurumsal/Iletisim'));
const IletisimFormu = lazy(() => import('./pages/kurumsal/IletisimFormu'));
const Blog = lazy(() => import('./pages/blog/Blog'));
const BlogDetail = lazy(() => import('./pages/blog/BlogDetail'));
const BlogForm = lazy(() => import('./pages/blog/BlogForm'));
const MyBlogPosts = lazy(() => import('./pages/blog/MyBlogPosts'));

function HomeOrRecoveryRedirect() {
  const hash = typeof window !== 'undefined' ? window.location.hash?.substring(1) || '' : '';
  const params = new URLSearchParams(hash);
  const isRecovery = params.get('type') === 'recovery' && params.get('access_token');
  if (isRecovery) return <Navigate to={`/reset-password${window.location.hash}`} replace />;
  return <Home />;
}

function LegacyBrandSlugRedirect() {
  const { slug } = useParams<{ slug: string }>();
  return <Navigate to={slug ? `/markalar/${slug}` : '/markalar'} replace />;
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <Toaster position="top-center" toastOptions={{ duration: 4000 }} />
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomeOrRecoveryRedirect />} />

                {/* Public */}
                <Route path="markalar" element={<MarkaVitrini />} />
                <Route path="markalar/:slug" element={<BrandDetailPage />} />
                <Route path="dijital-pazar" element={<DigitalMarket />} />
                <Route path="etkinlikler" element={<EventsPage />} />
                <Route path="etkinlikler/:slug" element={<EventDetailPage />} />
                <Route path="iletisim" element={<Iletisim />} />
                <Route path="iletisim-formu" element={<IletisimFormu />} />
                <Route path="blog/yaz" element={<ProtectedRoute requiresActiveMember={false}><BlogForm /></ProtectedRoute>} />
                <Route path="blog/yazilarim" element={<ProtectedRoute requiresActiveMember={false}><MyBlogPosts /></ProtectedRoute>} />
                <Route path="blog/duzenle/:id" element={<ProtectedRoute requiresActiveMember={false}><BlogForm /></ProtectedRoute>} />
                <Route path="blog" element={<Blog />} />
                <Route path="blog/:slug" element={<BlogDetail />} />
                <Route path="news" element={<Navigate to="/blog" replace />} />
                <Route path="news/:slug" element={<Navigate to="/blog" replace />} />

                {/* Legacy redirects */}
                <Route path="bilgili-markalar" element={<Navigate to="/markalar" replace />} />
                <Route path="bilgili-markalar/:slug" element={<LegacyBrandSlugRedirect />} />
                <Route path="events" element={<Navigate to="/etkinlikler" replace />} />

                {/* Auth */}
                <Route path="giris" element={<Login />} />
                <Route path="login" element={<Navigate to="/giris" replace />} />
                <Route path="kayit" element={<Register />} />
                <Route path="register" element={<Navigate to="/kayit" replace />} />
                <Route path="forgot-password" element={<ForgotPassword />} />
                <Route path="reset-password" element={<ResetPassword />} />
                <Route path="email-verification" element={<EmailVerification />} />
                <Route path="email-verified" element={<EmailVerified />} />

                {/* Membership flow */}
                <Route path="uyelik" element={<ProtectedRoute requiresActiveMember={false}><Membership /></ProtectedRoute>} />
                <Route path="onboarding" element={<Navigate to="/uyelik" replace />} />
                <Route path="onay-bekliyor" element={<ProtectedRoute requiresActiveMember={false}><PendingApproval /></ProtectedRoute>} />
                <Route path="pending-approval" element={<Navigate to="/onay-bekliyor" replace />} />
                <Route path="membership-rejected" element={<ProtectedRoute requiresActiveMember={false}><MembershipRejected /></ProtectedRoute>} />

                {/* Member */}
                <Route path="panel" element={<ProtectedRoute requiresActiveMember><MemberPanel /></ProtectedRoute>} />
                <Route path="dashboard" element={<Navigate to="/panel" replace />} />
                <Route path="marka-basvur" element={<ProtectedRoute requiresActiveMember><BrandApplication /></ProtectedRoute>} />
                <Route path="pop-up-basvur" element={<ProtectedRoute requiresActiveMember><BrandPopupApplication /></ProtectedRoute>} />
                <Route path="bilgili-markalar/pop-up-basvur" element={<Navigate to="/pop-up-basvur" replace />} />
                <Route path="markalarim" element={<ProtectedRoute requiresActiveMember><BrandOwnerPanel /></ProtectedRoute>} />

                {/* Admin */}
                <Route path="admin" element={<ProtectedRoute adminOnly requiresActiveMember={false}><AdminDashboard /></ProtectedRoute>} />

                <Route path="403" element={<Forbidden />} />
                <Route path="404" element={<NotFound />} />
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
