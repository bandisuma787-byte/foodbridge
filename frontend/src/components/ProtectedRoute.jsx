import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getStoredUser } from '../services/api';

export default function ProtectedRoute({ children, allowedRoles, user }) {
  const location = useLocation();
  const currentUser = user || getStoredUser();
  const token = localStorage.getItem('foodbridge_token');

  if (!currentUser || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    if (currentUser.role === 'DONOR') return <Navigate to="/donor-dashboard" replace />;
    if (currentUser.role === 'NGO') return <Navigate to="/ngo-dashboard" replace />;
    if (currentUser.role === 'ADMIN') return <Navigate to="/admin-dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
