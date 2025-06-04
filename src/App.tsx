import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import Layout from './components/layout/Layout';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
// Profile route doğrudan AlumniDashboard'a yönlendirilmiştir.
import AlumniDirectory from './pages/alumni/Directory';
import Events from './pages/events/Events';
import Jobs from './pages/jobs/Jobs';
import News from './pages/news/News';
import Forum from './pages/forum/Forum';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import NotFound from './pages/not-found/NotFound';
import About from './pages/About';
import ForgotPassword from './pages/auth/ForgotPassword';
import Onboarding from './pages/onboarding/Onboarding';
import AlumniDashboard from './pages/dashboard/AlumniDashboard';
import AlumniProfile from './pages/alumni/Profile';
import Overview from './pages/dashboard/Overview';
import AdminLogin from './pages/auth/AdminLogin';

// Protected Route Component
import ProtectedRoute from './components/auth/ProtectedRoute';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="onboarding" element={<Onboarding />} />
            <Route path="profile" element={
              <ProtectedRoute>
                <AlumniProfile />
              </ProtectedRoute>
            } />
            <Route path="alumni" element={<AlumniDirectory />} />
            <Route path="events" element={<Events />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="news" element={<News />} />
            <Route path="forum" element={<Forum />} />
            <Route
              path="admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="404" element={<NotFound />} />
            <Route path="dashboard" element={
              <ProtectedRoute>
                <AlumniDashboard />
              </ProtectedRoute>
            }>
              <Route index element={<Overview />} />
              <Route path="profile" element={<AlumniProfile />} />
            </Route>
            <Route path="admin-login" element={<AdminLogin />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;