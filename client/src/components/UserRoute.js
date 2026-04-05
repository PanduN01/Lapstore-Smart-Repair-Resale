import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const UserRoute = ({ children }) => {
  const { user, loading, isAdmin, isTechnician } = useAuth();

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (isTechnician) {
    if (user.isApproved && user.requestStatus === 'approved') {
      return <Navigate to="/technician/dashboard" replace />;
    }
    return <Navigate to="/technician/profile-progress" replace />;
  }

  return children;
};

export default UserRoute;
