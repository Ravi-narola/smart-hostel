import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// roles = allowed roles array, e.g. ['ADMIN','WARDEN']
// jao roles na hoy toh koi pan logged-in user jaai shake
export default function ProtectedRoute({ children, roles }) {
  const { auth } = useAuth();
  const location = useLocation();

  if (!auth) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(auth.user?.role)) {
    // Student ne admin panel na dikhe
    if (auth.user?.role === 'STUDENT') {
      return <Navigate to="/my-portal" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}
