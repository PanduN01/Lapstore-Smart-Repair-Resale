import React from "react";
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children, allowedRoles }) => {
  
  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");

  // If not logged in, redirect to login
  if (!token || !userStr) {
    return <Navigate to="/login" replace />;
  }

  try {
    const user = JSON.parse(userStr);
    
    // If no allowed roles specified, allow all authenticated users
    if (!allowedRoles || allowedRoles.length === 0) {
      return children;
    }

    // Check if user's role is allowed
    if (!allowedRoles.includes(user.role)) {
      // Redirect based on role
      if (user.role === "admin") {
        return <Navigate to="/admin/dashboard" replace />;
      } else if (user.role === "technician") {
        return <Navigate to="/technician/dashboard" replace />;
      } else {
        return <Navigate to="/dashboard" replace />;
      }
    }

    // For admin routes, also check isAdmin flag
    if (user.role === "admin" && !user.isAdmin) {
      return <Navigate to="/dashboard" replace />;
    }

    return children;
  } catch (err) {
    console.error("Auth error:", err);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return <Navigate to="/login" replace />;
  }
};

export default ProtectedRoute;
