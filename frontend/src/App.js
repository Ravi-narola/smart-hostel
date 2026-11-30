import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import Dashboard from './pages/Dashboard';

// Admin pages
import StudentsPage     from './pages/students/StudentsPage';
import RoomsPage        from './pages/rooms/RoomsPage';
import AttendancePage   from './pages/attendance/AttendancePage';
import LeavesPage       from './pages/leaves/LeavesPage';
import FeesPage         from './pages/fees/FeesPage';
import ComplaintsPage   from './pages/complaints/ComplaintsPage';
import MessPage         from './pages/mess/MessPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import UsersPage        from './pages/users/UsersPage';

// Student portal pages
import MyAttendance     from './pages/student/MyAttendance';
import MyLeaves         from './pages/student/MyLeaves';
import MyFees           from './pages/student/MyFees';
import MyComplaints     from './pages/student/MyComplaints';
import MyNotifications  from './pages/student/MyNotifications';

// ── Route guards ───────────────────────────────────────────────────────────
function RequireAuth({ children }) {
  const { auth } = useAuth();
  if (!auth) return <Navigate to="/login" replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { auth, isAdmin } = useAuth();
  if (!auth) return <Navigate to="/login" replace />;
  if (!isAdmin()) return <Navigate to="/" replace />;
  return children;
}

function AlreadyLoggedIn({ children }) {
  const { auth } = useAuth();
  if (auth) return <Navigate to="/" replace />;
  return children;
}

// ── App ────────────────────────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<AlreadyLoggedIn><LoginPage /></AlreadyLoggedIn>} />
      <Route path="/register" element={<AlreadyLoggedIn><RegisterPage /></AlreadyLoggedIn>} />
      <Route path="/forgot-password" element={<AlreadyLoggedIn><ForgotPasswordPage /></AlreadyLoggedIn>} />

      {/* Protected — all roles */}
      <Route path="/" element={<RequireAuth><Layout><Dashboard /></Layout></RequireAuth>} />

      {/* Mess and notifications — visible to all logged-in users */}
      <Route path="/mess"              element={<RequireAuth><Layout><MessPage /></Layout></RequireAuth>} />

      {/* Student portal routes */}
      <Route path="/my-attendance"     element={<RequireAuth><Layout><MyAttendance /></Layout></RequireAuth>} />
      <Route path="/my-leaves"         element={<RequireAuth><Layout><MyLeaves /></Layout></RequireAuth>} />
      <Route path="/my-fees"           element={<RequireAuth><Layout><MyFees /></Layout></RequireAuth>} />
      <Route path="/my-complaints"     element={<RequireAuth><Layout><MyComplaints /></Layout></RequireAuth>} />
      <Route path="/my-notifications"  element={<RequireAuth><Layout><MyNotifications /></Layout></RequireAuth>} />

      {/* Admin-only routes */}
      <Route path="/students"      element={<RequireAdmin><Layout><StudentsPage /></Layout></RequireAdmin>} />
      <Route path="/rooms"         element={<RequireAdmin><Layout><RoomsPage /></Layout></RequireAdmin>} />
      <Route path="/attendance"    element={<RequireAdmin><Layout><AttendancePage /></Layout></RequireAdmin>} />
      <Route path="/leaves"        element={<RequireAdmin><Layout><LeavesPage /></Layout></RequireAdmin>} />
      <Route path="/fees"          element={<RequireAdmin><Layout><FeesPage /></Layout></RequireAdmin>} />
      <Route path="/complaints"    element={<RequireAdmin><Layout><ComplaintsPage /></Layout></RequireAdmin>} />
      <Route path="/notifications" element={<RequireAdmin><Layout><NotificationsPage /></Layout></RequireAdmin>} />
      <Route path="/users"         element={<RequireAdmin><Layout><UsersPage /></Layout></RequireAdmin>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
