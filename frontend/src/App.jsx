import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './contexts/authStore';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import BarbershopPage from './pages/BarbershopPage';

// Admin
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminBarbershops from './pages/admin/AdminBarbershops';
import AdminUsers from './pages/admin/AdminUsers';
import AdminRevenue from './pages/admin/AdminRevenue';

// Owner
import OwnerLayout from './components/shared/OwnerLayout';
import OwnerDashboard from './pages/client/OwnerDashboard';
import OwnerBarbers from './pages/client/OwnerBarbers';
import OwnerServices from './pages/client/OwnerServices';
import OwnerAppointments from './pages/client/OwnerAppointments';
import OwnerSettings from './pages/client/OwnerSettings';

// Barber
import BarberLayout from './components/barber/BarberLayout';
import BarberDashboard from './pages/barber/BarberDashboard';
import BarberSchedule from './pages/barber/BarberSchedule';
import BarberWorkingHours from './pages/barber/BarberWorkingHours';

// Client
import ClientLayout from './components/client/ClientLayout';
import ClientDashboard from './pages/client/ClientDashboard';
import ClientAppointments from './pages/client/ClientAppointments';
import ClientProfile from './pages/client/ClientProfile';

import LoadingSpinner from './components/shared/LoadingSpinner';

const PrivateRoute = ({ children, roles }) => {
  const { isAuthenticated, user, isLoading } = useAuthStore();
  if (isLoading) return <LoadingSpinner fullscreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, user, isLoading } = useAuthStore();
  if (isLoading) return <LoadingSpinner fullscreen />;
  if (isAuthenticated) {
    if (user?.role === 'admin_master') return <Navigate to="/admin" replace />;
    if (user?.role === 'barbershop_owner') return <Navigate to="/owner" replace />;
    if (user?.role === 'barber') return <Navigate to="/barber" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

export default function App() {
  const { initialize } = useAuthStore();
  useEffect(() => { initialize(); }, []);

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/barbearia/:slug" element={<BarbershopPage />} />
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

      {/* Admin Master */}
      <Route path="/admin" element={<PrivateRoute roles={['admin_master']}><AdminLayout /></PrivateRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="barbershops" element={<AdminBarbershops />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="revenue" element={<AdminRevenue />} />
      </Route>

      {/* Barbershop Owner */}
      <Route path="/owner" element={<PrivateRoute roles={['barbershop_owner','admin_master']}><OwnerLayout /></PrivateRoute>}>
        <Route index element={<OwnerDashboard />} />
        <Route path="barbers" element={<OwnerBarbers />} />
        <Route path="services" element={<OwnerServices />} />
        <Route path="appointments" element={<OwnerAppointments />} />
        <Route path="settings" element={<OwnerSettings />} />
      </Route>

      {/* Barber */}
      <Route path="/barber" element={<PrivateRoute roles={['barber']}><BarberLayout /></PrivateRoute>}>
        <Route index element={<BarberDashboard />} />
        <Route path="schedule" element={<BarberSchedule />} />
        <Route path="hours" element={<BarberWorkingHours />} />
      </Route>

      {/* Client */}
      <Route path="/dashboard" element={<PrivateRoute roles={['client']}><ClientLayout /></PrivateRoute>}>
        <Route index element={<ClientDashboard />} />
        <Route path="appointments" element={<ClientAppointments />} />
        <Route path="profile" element={<ClientProfile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
