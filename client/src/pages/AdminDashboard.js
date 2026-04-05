import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiHome, FiPlusCircle, FiShoppingCart, FiTool, FiPackage,
  FiUsers, FiMonitor, FiUserCheck, FiUserPlus, FiDollarSign,
  FiLogOut, FiCreditCard, FiActivity, FiTrendingUp, FiShield,
  FiInbox, FiMessageSquare, FiStar
} from "react-icons/fi";
import api from "../config/api";
import { useAuth } from "../context/AuthContext";
import "./AdminDashboard.css";

/* ─── Import sub-page components ─── */
import AdminAddLaptop from "./AdminAddLaptop";
import AdminLaptopPurchases from "./AdminLaptopPurchases";
import AdminRepairPayments from "./AdminRepairPayments";
import AdminPurchases from "./AdminPurchases";
import AdminAllOrders from "./AdminAllOrders";
import AdminManageUsers from "./AdminManageUsers";
import AdminManageLaptops from "./AdminManageLaptops";
import AdminTechnicianRequests from "./AdminTechnicianRequests";
import AdminManageTechnicians from "./AdminManageTechnicians";
import AdminSellRequests from "./AdminSellRequests";
import AdminWallet from "./AdminWallet";
import AdminInbox from "./AdminInbox";
import AdminInquiries from "./AdminInquiries";
import AdminRepairRequests from "./AdminRepairRequests";
import AdminReviews from "./AdminReviews";

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.35 } };

/* ─── Tab config ─── */
const SIDEBAR_SECTIONS = [
  {
    label: "Main",
    items: [
      { key: "dashboard", label: "Dashboard", icon: <FiHome /> },
      { key: "inbox", label: "Inbox", icon: <FiInbox /> },
      { key: "repair-requests", label: "Repair Requests", icon: <FiTool /> },
      { key: "inquiry-monitor", label: "Inquiry Monitor", icon: <FiMessageSquare /> },
      { key: "reviews", label: "Customer Reviews", icon: <FiStar /> },
    ]
  },
  {
    label: "Products",
    items: [
      { key: "add-laptop", label: "Add Laptop", icon: <FiPlusCircle /> },
      { key: "manage-laptops", label: "Manage Laptops", icon: <FiMonitor /> },
    ]
  },
  {
    label: "Orders & Payments",
    items: [
      { key: "orders", label: "All Orders", icon: <FiShoppingCart /> },
      { key: "laptop-purchases", label: "Laptop Purchases", icon: <FiPackage /> },
      { key: "purchases", label: "All Purchases", icon: <FiCreditCard /> },
      { key: "repair-payments", label: "Repair Payments", icon: <FiTool /> },
      { key: "wallet", label: "Withdrawal Requests", icon: <FiDollarSign /> },
    ]
  },
  {
    label: "Users & Technicians",
    items: [
      { key: "manage-users", label: "Manage Users", icon: <FiUsers /> },
      { key: "technician-requests", label: "Technician Requests", icon: <FiUserPlus /> },
      { key: "manage-technicians", label: "Manage Technicians", icon: <FiUserCheck /> },
      { key: "sell-requests", label: "Sell Requests", icon: <FiTrendingUp /> },
    ]
  }
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { logout, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0, totalTechnicians: 0, totalLaptops: 0,
    pendingRepairs: 0, completedOrders: 0
  });

  useEffect(() => {
    if (!isAdmin) { navigate("/dashboard"); return; }
    fetchDashboardStats();
  }, [isAdmin, navigate]);

  const fetchDashboardStats = async () => {
    try {
      const res = await api.get("/admin/dashboard-stats");
      setStats(res.data);
    } catch (err) { console.error("Error fetching stats:", err); }
    finally { setLoading(false); }
  };

  const handleLogout = () => { logout(); navigate("/login"); };

  const tabTitles = {
    "dashboard": "Dashboard Overview",
    "add-laptop": "Add New Laptop",
    "manage-laptops": "Manage Laptops",
    "orders": "All Orders",
    "laptop-purchases": "Laptop Purchases",
    "purchases": "All Purchases",
    "repair-payments": "Repair Payments",
    "wallet": "Withdrawal Requests",
    "manage-users": "Manage Users",
    "technician-requests": "Technician Requests",
    "manage-technicians": "Manage Technicians",
    "sell-requests": "Sell Laptop Requests",
    "inbox": "Inbox",
    "repair-requests": "Repair Requests",
    "inquiry-monitor": "Inquiry Monitor",
  };

  const STAT_CARDS = [
    { key: "users", label: "Total Users", value: stats.totalUsers, icon: <FiUsers />, color: "#6366f1" },
    { key: "technicians", label: "Technicians", value: stats.totalTechnicians, icon: <FiUserCheck />, color: "#3b82f6" },
    { key: "laptops", label: "Total Laptops", value: stats.totalLaptops, icon: <FiMonitor />, color: "#10b981" },
    { key: "repairs", label: "Pending Repairs", value: stats.pendingRepairs, icon: <FiTool />, color: "#f59e0b" },
    { key: "orders", label: "Completed Orders", value: stats.completedOrders, icon: <FiShoppingCart />, color: "#a855f7" },
  ];

  const QUICK_ACTIONS = [
    { label: "Add Laptop", tab: "add-laptop", icon: <FiPlusCircle />, color: "#6366f1" },
    { label: "View Orders", tab: "orders", icon: <FiShoppingCart />, color: "#3b82f6" },
    { label: "Repair Payments", tab: "repair-payments", icon: <FiTool />, color: "#10b981" },
    { label: "Manage Users", tab: "manage-users", icon: <FiUsers />, color: "#f59e0b" },
    { label: "Manage Laptops", tab: "manage-laptops", icon: <FiMonitor />, color: "#a855f7" },
    { label: "Tech Requests", tab: "technician-requests", icon: <FiUserPlus />, color: "#f97316" },
    { label: "Sell Requests", tab: "sell-requests", icon: <FiTrendingUp />, color: "#ec4899" },
    { label: "Withdrawals", tab: "wallet", icon: <FiDollarSign />, color: "#14b8a6" },
  ];

  if (loading) {
    return (
      <div className="adm-dashboard-wrapper">
        <div className="adm-loading"><div className="adm-spinner"></div><p>Loading dashboard...</p></div>
      </div>
    );
  }

  return (
    <div className="adm-dashboard-wrapper">
      {/* ════════ SIDEBAR ════════ */}
      <motion.aside className="adm-sidebar" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 }}>
        <div className="adm-sidebar-header">
          <FiShield className="adm-sidebar-logo-icon" />
          <span>Admin Panel</span>
        </div>
        <nav className="adm-sidebar-nav">
          {SIDEBAR_SECTIONS.map((section) => (
            <div key={section.label} className="adm-nav-group">
              <div className="adm-nav-section-label">{section.label}</div>
              <ul>
                {section.items.map((item) => (
                  <li key={item.key}
                    className={activeTab === item.key ? "active" : ""}
                    onClick={() => setActiveTab(item.key)}
                  >
                    <span className="adm-nav-icon">{item.icon}</span>
                    <span className="adm-nav-label">{item.label}</span>
                    {activeTab === item.key && <motion.div className="adm-nav-indicator" layoutId="adminActiveTab" />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="adm-sidebar-divider"></div>
          <button className="adm-logout-btn" onClick={handleLogout}>
            <FiLogOut /> Logout
          </button>
        </nav>
      </motion.aside>

      {/* ════════ MAIN CONTENT ════════ */}
      <div className="adm-dashboard-main">
        <motion.header className="adm-dashboard-header" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <div className="adm-header-left">
            <h3>{tabTitles[activeTab] || "Dashboard"}</h3>
            <span className="adm-breadcrumb">Admin Panel / {tabTitles[activeTab]}</span>
          </div>
        </motion.header>

        <div className="adm-dashboard-content">
          <AnimatePresence mode="wait">

            {/* ════════ DASHBOARD TAB ════════ */}
            {activeTab === "dashboard" && (
              <motion.div key="dashboard" className="adm-tab-panel" {...fadeUp}>
                <div className="adm-stats-grid">
                  {STAT_CARDS.map((card, i) => (
                    <motion.div key={card.key} className="adm-stat-card"
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{ y: -4, boxShadow: `0 12px 30px ${card.color}18` }}
                    >
                      <div className="adm-stat-icon-wrap" style={{ background: `${card.color}12`, color: card.color }}>
                        {card.icon}
                      </div>
                      <div className="adm-stat-content">
                        <span className="adm-stat-label">{card.label}</span>
                        <span className="adm-stat-value">{card.value}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="adm-quick-actions">
                  <h3 className="adm-section-title"><FiActivity /> Quick Actions</h3>
                  <div className="adm-action-grid">
                    {QUICK_ACTIONS.map((action, i) => (
                      <motion.button key={i} className="adm-action-card"
                        onClick={() => setActiveTab(action.tab)}
                        whileHover={{ y: -3, boxShadow: `0 10px 30px ${action.color}15` }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="adm-action-icon" style={{ background: `${action.color}12`, color: action.color }}>
                          {action.icon}
                        </div>
                        <span>{action.label}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ════════ SUB-PAGE TABS ════════ */}
            {activeTab === "add-laptop" && (
              <motion.div key="add-laptop" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminAddLaptop />
              </motion.div>
            )}
            {activeTab === "manage-laptops" && (
              <motion.div key="manage-laptops" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminManageLaptops />
              </motion.div>
            )}
            {activeTab === "orders" && (
              <motion.div key="orders" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminAllOrders />
              </motion.div>
            )}
            {activeTab === "laptop-purchases" && (
              <motion.div key="laptop-purchases" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminLaptopPurchases />
              </motion.div>
            )}
            {activeTab === "purchases" && (
              <motion.div key="purchases" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminPurchases />
              </motion.div>
            )}
            {activeTab === "repair-payments" && (
              <motion.div key="repair-payments" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminRepairPayments />
              </motion.div>
            )}
            {activeTab === "wallet" && (
              <motion.div key="wallet" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminWallet />
              </motion.div>
            )}
            {activeTab === "manage-users" && (
              <motion.div key="manage-users" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminManageUsers />
              </motion.div>
            )}
            {activeTab === "technician-requests" && (
              <motion.div key="technician-requests" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminTechnicianRequests />
              </motion.div>
            )}
            {activeTab === "manage-technicians" && (
              <motion.div key="manage-technicians" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminManageTechnicians />
              </motion.div>
            )}
            {activeTab === "sell-requests" && (
              <motion.div key="sell-requests" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminSellRequests />
              </motion.div>
            )}
            {activeTab === "inbox" && (
              <motion.div key="inbox" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminInbox />
              </motion.div>
            )}
            {activeTab === "inquiry-monitor" && (
              <motion.div key="inquiry-monitor" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminInquiries />
              </motion.div>
            )}
            {activeTab === "repair-requests" && (
              <motion.div key="repair-requests" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminRepairRequests />
              </motion.div>
            )}
            {activeTab === "reviews" && (
              <motion.div key="reviews" className="adm-tab-panel adm-embedded" {...fadeUp}>
                <AdminReviews />
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        <footer className="adm-dashboard-footer">© 2026 Lapstore. All rights reserved.</footer>
      </div>
    </div>
  );
};

export default AdminDashboard;
