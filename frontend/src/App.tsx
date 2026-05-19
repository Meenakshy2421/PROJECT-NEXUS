import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import GuestAccess from './pages/GuestAccess';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import TuyaLink from './pages/TuyaLink';
import AuditLogs from './pages/AuditLogs';
import Scenes from './pages/Scenes';
import Schedules from './pages/Schedules';
import Admin from './pages/Admin';
import AddDevice from './pages/AddDevice';
import SensorAlarmSettings from './pages/SensorAlarmSettings';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import ResetPassword from './pages/ResetPassword';
import ForgotPassword from './pages/ForgotPassword';
import ForgotPasswordConfirm from './pages/ForgotPasswordConfirm';
import ResetPasswordSuccess from './pages/ResetPasswordSuccess';
import RoomPage from './pages/RoomPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/guest-access" element={<GuestAccess />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/forgot-password/confirm" element={<ForgotPasswordConfirm />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/reset-password/success" element={<ResetPasswordSuccess />} />
        
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/tuya-link" element={<TuyaLink />} />
          <Route path="/audit" element={<AuditLogs />} />
          <Route path="/scenes" element={<Scenes />} />
          <Route path="/schedules" element={<Schedules />} />
          <Route path="/users" element={<Admin />} />
          <Route path="/add-device" element={<AddDevice />} />
          <Route path="/sensors/:deviceId/settings" element={<SensorAlarmSettings />} />
          <Route path="/super-admin" element={<SuperAdminDashboard />} />
          <Route path="/room/:roomId" element={<RoomPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
