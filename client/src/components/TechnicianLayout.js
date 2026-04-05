import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./TechnicianLayout.css";

const TechnicianLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path ? "active" : "";

  return (
    <div className="technician-layout">
      {/* Technician Sidebar */}
      <aside className="technician-sidebar">
        <div className="sidebar-header">
          <h2>Technician Panel</h2>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li className={isActive("/technician/dashboard")} onClick={() => navigate("/technician/dashboard")}>
              <span className="nav-icon">📊</span>
              Dashboard
            </li>
            <li className={isActive("/technician/repairs")} onClick={() => navigate("/technician/repairs")}>
              <span className="nav-icon">🔧</span>
              Repair Requests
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

      {/* Technician Main Content */}
      <main className="technician-main">
        <header className="technician-header-bar">
          <div className="header-title">
            <h1>Laptop Repair Booking - Technician</h1>
          </div>
          <div className="header-user">
            <span>Technician</span>
          </div>
        </header>
        <div className="technician-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default TechnicianLayout;
