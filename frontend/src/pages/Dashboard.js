import React from 'react';
import { useAuth } from '../context/AuthContext';
import AdminDashboard from './AdminDashboard';
import StudentDashboard from './student/StudentDashboard';

export default function Dashboard() {
  const { isAdmin } = useAuth();
  return isAdmin() ? <AdminDashboard /> : <StudentDashboard />;
}
