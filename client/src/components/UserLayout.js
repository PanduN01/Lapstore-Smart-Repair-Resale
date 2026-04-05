import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./UserLayout.css";

const UserLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path ? "active" : "";

  return (
    <div className="user-layout">
      {/* User Sidebar */}
      <aside className="user-sidebar">
        <div className="sidebar-header">
          <h2>Lapstore</h2>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li className={isActive("/dashboard")} onClick={() => navigate("/dashboard")}>
              <span className="nav-icon">🏠</span>
              Dashboard
            </li>
            <li className={isActive("/my-orders")} onClick={() => navigate("/my-orders")}>
              <span className="nav-icon">📦</span>
              My Orders
            </li>
            <li className={isActive("/my-bookings")} onClick={() => navigate("/my-bookings")}>
              <span className="nav-icon">🔧</span>
              My Bookings
            </li>
            <li className={isActive("/book-repair")} onClick={() => navigate("/book-repair")}>
              <span className="nav-icon">➕</span>
              Book Repair
            </li>
            <li className={isActive("/profile")} onClick={() => navigate("/profile")}>
              <span className="nav-icon">👤</span>
              My Profile
            </li>
          </ul>
        </nav>
        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      {/* User Main Content */}
      <main className="user-main">
        <header className="user-header-bar">
          <div className="header-title">
            <h1>Laptop Repair Booking</h1>
          </div>
          <div className="header-actions">
            <button className="back-btn" onClick={() => navigate("/")}>
              Back to Shop
            </button>
            <span className="user-name">User</span>
          </div>
        </header>
        <div className="user-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default UserLayout;
