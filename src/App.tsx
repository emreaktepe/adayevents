import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import Layout from './components/layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AlumniDirectory from './pages/alumni/Directory';
import Events from './pages/Events';
import Jobs from './pages/jobs/Jobs';
import News from './pages/news/News';
import NewsDetail from './pages/news/NewsDetail';
import Forum from './pages/forum/Forum';
import NewDiscussion from './pages/forum/NewDiscussion';
import DiscussionDetail from './pages/forum/DiscussionDetail';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import ManageNews from './pages/admin/ManageNews';
import NewsForm from './pages/admin/NewsForm';
import UniversalDashboard from './pages/dashboard/AlumniDashboard';
import ModerationDashboard from './pages/dashboard/ModerationDashboard';
import StudentDashboard from './pages/dashboard/StudentDashboard';
import NotFound from './pages/NotFound';
import About from './pages/About';
import ForgotPassword from './pages/auth/ForgotPassword';
import Onboarding from './pages/onboarding/Onboarding';
import AlumniProfile from './pages/alumni/Profile';
import AlumniView from './pages/alumni/AlumniProfile';

import Forbidden from './pages/auth/Forbidden';
import PendingApproval from './pages/status/PendingApproval';
import MembershipRejected from './pages/status/MembershipRejected';
import EmailVerified from './pages/auth/EmailVerified';
import EmailVerification from './pages/auth/EmailVerification';
import AuthDebug from './pages/debug/AuthDebug';

// Kurumsal Pages
import Tarihce from './pages/kurumsal/Tarihce';
import Hakkimizda from './pages/kurumsal/Hakkimizda';
import IdariKurullar from './pages/kurumsal/IdariKurullar';
import YonetimKurulu from './pages/kurumsal/YonetimKurulu';
import DenetimKurulu from './pages/kurumsal/DenetimKurulu';
import DisiplinKurulu from './pages/kurumsal/DisiplinKurulu';
import Komiteler from './pages/kurumsal/Komiteler';
import DernekLogosu from './pages/kurumsal/DernekLogosu';
import AydinlatmaMetni from './pages/kurumsal/AydinlatmaMetni';

// Protected Route Component
import ProtectedRoute from './components/auth/ProtectedRoute';
import DuesProtectedRoute from './components/auth/DuesProtectedRoute';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <Routes>
          <Route element={<Layout />}>
            {/* Public Routes */}
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            
            {/* Kurumsal Routes */}
            <Route path="kurumsal/tarihce" element={<Tarihce />} />
            <Route path="kurumsal/hakkimizda" element={<Hakkimizda />} />
            <Route path="kurumsal/idari-kurullar" element={<IdariKurullar />} />
            <Route path="kurumsal/yonetim-kurulu" element={<YonetimKurulu />} />
            <Route path="kurumsal/denetim-kurulu" element={<DenetimKurulu />} />
            <Route path="kurumsal/disiplin-kurulu" element={<DisiplinKurulu />} />
            <Route path="kurumsal/komiteler" element={<Komiteler />} />
            <Route path="kurumsal/dernek-logosu" element={<DernekLogosu />} />
            <Route path="kurumsal/aydinlatma-metni" element={<AydinlatmaMetni />} />
            
            {/* Simplified Authentication Routes */}
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            
            {/* Email Verification Routes */}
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
            <Route path="profile" element={
              <ProtectedRoute>
                <DuesProtectedRoute>
                  <AlumniProfile />
                </DuesProtectedRoute>
              </ProtectedRoute>
            } />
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
      </AuthProvider>
    </Router>
    </ErrorBoundary>
  );
}

export default App;