import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import { NavigationVisibilityProvider } from './hooks/useNavigationVisibility';
import Layout from './components/layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';

// Loading component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
  </div>
);

// Eager loaded - Critical for initial render
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DuesProtectedRoute from './components/auth/DuesProtectedRoute';

// Lazy loaded pages - Non-critical routes
const About = lazy(() => import('./pages/About'));
const Podcasts = lazy(() => import('./pages/Podcasts'));
const AlumniDirectory = lazy(() => import('./pages/alumni/Directory'));
const AlumniView = lazy(() => import('./pages/alumni/AlumniProfile'));
const Events = lazy(() => import('./pages/Events'));
const BilgiliMarkalar = lazy(() => import('./pages/brands/BilgiliMarkalar'));
const BrandDetail = lazy(() => import('./pages/brands/BrandDetail'));
const BrandApplication = lazy(() => import('./pages/brands/BrandApplication'));
const BrandPopupApplication = lazy(() => import('./pages/brands/BrandPopupApplication'));
const BilgiArsiv = lazy(() => import('./pages/archive/BilgiArsiv'));
const Jobs = lazy(() => import('./pages/jobs/Jobs'));
const News = lazy(() => import('./pages/news/News'));
const NewsDetail = lazy(() => import('./pages/news/NewsDetail'));
const Forum = lazy(() => import('./pages/forum/Forum'));
const NewDiscussion = lazy(() => import('./pages/forum/NewDiscussion'));
const DiscussionDetail = lazy(() => import('./pages/forum/DiscussionDetail'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const Onboarding = lazy(() => import('./pages/onboarding/Onboarding'));
const Forbidden = lazy(() => import('./pages/auth/Forbidden'));
const PendingApproval = lazy(() => import('./pages/status/PendingApproval'));
const MembershipRejected = lazy(() => import('./pages/status/MembershipRejected'));
const EmailVerified = lazy(() => import('./pages/auth/EmailVerified'));
const EmailVerification = lazy(() => import('./pages/auth/EmailVerification'));
const AuthDebug = lazy(() => import('./pages/debug/AuthDebug'));

/** Ana sayfada şifre sıfırlama (recovery) hash'i varsa /reset-password'e yönlendir; yoksa Home göster */
function HomeOrRecoveryRedirect() {
  const hash = typeof window !== 'undefined' ? window.location.hash?.substring(1) || '' : '';
  const params = new URLSearchParams(hash);
  const isRecovery = params.get('type') === 'recovery' && params.get('access_token');
  if (isRecovery) {
    return <Navigate to={`/reset-password${window.location.hash}`} replace />;
  }
  return <Home />;
}

// Admin & Dashboard - Heavy pages, definitely lazy load
const AdminDashboard = lazy(() => import('./pages/dashboard/AdminDashboard'));
const ManageNews = lazy(() => import('./pages/admin/ManageNews'));
const NewsForm = lazy(() => import('./pages/admin/NewsForm'));
const UniversalDashboard = lazy(() => import('./pages/dashboard/AlumniDashboard'));
const ModerationDashboard = lazy(() => import('./pages/dashboard/ModerationDashboard'));

// Kurumsal Pages - Lazy loaded
const Hakkimizda = lazy(() => import('./pages/kurumsal/Hakkimizda'));
const Kurullar = lazy(() => import('./pages/kurumsal/Kurullar'));
const DernekLogosu = lazy(() => import('./pages/kurumsal/DernekLogosu'));
const AydinlatmaMetni = lazy(() => import('./pages/kurumsal/AydinlatmaMetni'));
const GizlilikPolitikasi = lazy(() => import('./pages/kurumsal/GizlilikPolitikasi'));
const KullanimKosullari = lazy(() => import('./pages/kurumsal/KullanimKosullari'));
const Iletisim = lazy(() => import('./pages/kurumsal/Iletisim'));
const MezunElKitabi = lazy(() => import('./pages/kurumsal/MezunElKitabi'));

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <NavigationVisibilityProvider>
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              <Route element={<Layout />}>
            {/* Public Routes - index: şifre sıfırlama hash'i varsa /reset-password'e yönlendir */}
            <Route index element={<HomeOrRecoveryRedirect />} />
            <Route path="about" element={<About />} />
            <Route path="podcasts" element={<Podcasts />} />
            
            {/* Kurumsal Routes */}
            <Route path="kurumsal/hakkimizda" element={<Hakkimizda />} />
            <Route path="kurumsal/kurullar" element={<Kurullar />} />
            <Route path="kurumsal/dernek-logosu" element={<DernekLogosu />} />
            <Route path="kurumsal/aydinlatma-metni" element={<AydinlatmaMetni />} />
            <Route path="kurumsal/gizlilik-politikasi" element={<GizlilikPolitikasi />} />
            <Route path="kurumsal/kullanim-kosullari" element={<KullanimKosullari />} />
            <Route path="kurumsal/iletisim" element={<Iletisim />} />
            <Route path="kurumsal/mezun-el-kitabi" element={<MezunElKitabi />} />
            
            {/* Simplified Authentication Routes */}
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            
            {/* Email Verification Routes */}
            <Route path="email-verification" element={<EmailVerification />} />
            <Route path="auth/email-verification" element={<EmailVerification />} />
            <Route path="email-verified" element={<EmailVerified />} />
            
            {/* Status Pages - Not protected to avoid infinite loops */}
            <Route path="pending-approval" element={
              <ProtectedRoute requiresActiveUser={false}>
                <PendingApproval />
              </ProtectedRoute>
            } />
            <Route path="membership-rejected" element={
              <ProtectedRoute requiresActiveUser={false}>
                <MembershipRejected />
              </ProtectedRoute>
            } />
            
            {/* Onboarding Flow */}
            <Route path="onboarding" element={
              <ProtectedRoute requiresActiveUser={false}>
                <Onboarding />
              </ProtectedRoute>
            } />
            
            {/* Protected Routes - Alumni/Student Access */}
            <Route path="alumni" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <AlumniDirectory />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="alumni/view/:id" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <AlumniView />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="events" element={<Events />} />
            <Route path="bilgili-markalar" element={<BilgiliMarkalar />} />
            <Route path="bilgi-arsiv" element={<BilgiArsiv />} />
            <Route path="bilgili-markalar/basvur" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <BrandApplication />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="bilgili-markalar/pop-up-basvur" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <BrandPopupApplication />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="bilgili-markalar/:slug" element={<BrandDetail />} />
            <Route path="jobs" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <Jobs />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="news" element={<News />} />
            <Route path="news/:slug" element={<NewsDetail />} />
            <Route path="forum" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <Forum />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="forum/new" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <NewDiscussion />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="forum/:id" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <DiscussionDetail />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            
            {/* Universal Dashboard Route - Role-based content */}
            <Route path="dashboard" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <UniversalDashboard />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
            
            {/* Moderator Routes */}
            <Route path="moderation" element={
              <ProtectedRoute moderatorAccess>
                <ModerationDashboard />
              </ProtectedRoute>
            } />
            
            {/* Admin Routes */}
            <Route path="admin" element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            
            {/* News Management Routes - Now accessible by moderators */}
            <Route path="admin/manage-news" element={
              <ProtectedRoute moderatorAccess>
                <ManageNews />
              </ProtectedRoute>
            } />
            <Route path="admin/news/create" element={
              <ProtectedRoute moderatorAccess>
                <NewsForm />
              </ProtectedRoute>
            } />
            <Route path="admin/news/edit/:id" element={
              <ProtectedRoute moderatorAccess>
                <NewsForm />
              </ProtectedRoute>
            } />
            
            {/* Debug Routes (Development) */}
            <Route path="debug/auth" element={
              <ProtectedRoute>
                <AuthDebug />
              </ProtectedRoute>
            } />
            
            {/* Error Pages */}
            <Route path="404" element={<NotFound />} />
            <Route path="403" element={<Forbidden />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
              </Route>
            </Routes>
          </Suspense>
          </NavigationVisibilityProvider>
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;