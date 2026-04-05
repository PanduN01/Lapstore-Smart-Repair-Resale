import React from "react";
import { Navigate, useLocation } from "react-router-dom";

const RoleProtectedRoute = ({ children, allowedRole }) => {
  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");
  const location = useLocation();

  // If not logged in, redirect to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  let user;
  try {
    user = JSON.parse(userStr);
  } catch (err) {
    console.error("Error parsing user data:", err);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return <Navigate to="/login" replace />;
  }

  // If no user data, redirect to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If no allowed role specified, redirect to login
  if (!allowedRole) {
    return <Navigate to="/login" replace />;
  }

  // Convert allowedRole to array for consistent handling
  const allowedRoles = Array.isArray(allowedRole) ? allowedRole : [allowedRole];

  // If user role doesn't match allowed role
  if (!allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    if (user.role === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    } else if (user.role === "technician") {
      // Technicians go to profile progress (always allowed for technicians)
      return <Navigate to="/technician/profile-progress" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
  }

  // Get current path
  const currentPath = location.pathname;

  // SPECIAL HANDLING FOR TECHNICIAN ROUTES
  if (user.role === "technician") {
    // If trying to access dashboard but not approved, redirect to profile progress
    if (currentPath === "/technician/dashboard") {
      if (!user.isApproved || user.requestStatus !== "approved") {
        return <Navigate to="/technician/profile-progress" replace />;
      }
    }
    
    // Profile progress is always allowed for technicians (no approval check)
    // No redirect needed - allow access
  }

  return children;
};

export default RoleProtectedRoute;
