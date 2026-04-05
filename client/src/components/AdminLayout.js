import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./AdminLayout.css";

const AdminLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path ? "active" : "";

  return (
    <div className="admin-layout">
      {/* Admin Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <h2>Admin Panel</h2>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li className={isActive("/admin/dashboard")} onClick={() => navigate("/admin/dashboard")}>
              <span className="nav-icon">📊</span>
              Dashboard
            </li>
            <li className={isActive("/admin/manage-laptops")} onClick={() => navigate("/admin/manage-laptops")}>
              <span className="nav-icon">💻</span>
              Manage Laptops
            </li>
            <li className={isActive("/admin/add-laptop")} onClick={() => navigate("/admin/add-laptop")}>
              <span className="nav-icon">➕</span>
              Add Laptop
            </li>
            <li className={isActive("/admin/orders")} onClick={() => navigate("/admin/orders")}>
              <span className="nav-icon">📦</span>
              All Orders
            </li>
            <li className={isActive("/admin/manage-users")} onClick={() => navigate("/admin/manage-users")}>
              <span className="nav-icon">👥</span>
              Manage Users
            </li>
            <li className={isActive("/ai-diagnostics")} onClick={() => navigate("/ai-diagnostics")}>
              <span className="nav-icon">🤖</span>
              AI Diagnostics
            </li>
          </ul>
        </nav>
        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      {/* Admin Main Content */}
      <main className="admin-main">
        <header className="admin-header">
          <div className="header-title">
            <h1>Laptop Repair Booking - Admin</h1>
          </div>
          <div className="header-user">
            <span>Admin</span>
          </div>
        </header>
        <div className="admin-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
