import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiHome, FiFileText, FiTool, FiDollarSign, FiUser, FiLogOut,
  FiChevronRight, FiMonitor, FiActivity, FiCheckCircle, FiClock,
  FiTrendingUp, FiEye, FiX, FiSend, FiMail,
  FiAlertCircle, FiCalendar, FiPlay, FiCheck, FiLock, FiSearch,
  FiInbox, FiPower, FiTrash2
} from "react-icons/fi";
import api, { API_URL } from "../config/api";
import { useAuth } from "../context/AuthContext";
import "./TechnicianDashboard.css";

/* ─── Animation helpers ─── */
const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.35 } };
const stagger = { animate: { transition: { staggerChildren: 0.08 } } };

/* ─── Tab config ─── */
const TABS = [
  { key: "dashboard", label: "Dashboard", icon: <FiHome /> },
  { key: "pending", label: "Pending Requests", icon: <FiFileText /> },
  { key: "active", label: "Active Repairs", icon: <FiTool /> },
  { key: "earnings", label: "My Earnings", icon: <FiDollarSign /> },
  { key: "inbox", label: "Inbox", icon: <FiInbox /> },
];

const TechnicianDashboard = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  /* ─── Shared state ─── */
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  /* ─── Dashboard state ─── */
  const [dashStats, setDashStats] = useState({
    totalRepairs: 0, pendingRequests: 0, activeRepairs: 0,
    completedRepairs: 0, totalEarnings: 0, pendingPayouts: 0
  });
  const [recentRepairs, setRecentRepairs] = useState([]);

  /* ─── Pending Requests state ─── */
  const [pendingRequests, setPendingRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [estimatedPrice, setEstimatedPrice] = useState('');
  const [technicianMessage, setTechnicianMessage] = useState('');
  const [showModal, setShowModal] = useState(false);

  /* ─── Active Repairs state ─── */
  const [activeRepairsList, setActiveRepairsList] = useState([]);
  const [repairFilter, setRepairFilter] = useState('all');

  /* ─── Earnings state ─── */
  const [earningsRepairs, setEarningsRepairs] = useState([]);
  const [earningsStats, setEarningsStats] = useState({ totalEarnings: 0, pendingPayouts: 0, completedRepairs: 0 });

  /* ─── Profile Dropdown state ─── */
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);

  /* ─── Account Request modal state ─── */
  const [showAccountModal, setShowAccountModal] = useState(null); // 'deactivate' | 'delete' | null
  const [accountReason, setAccountReason] = useState('');
  const [accountSubmitting, setAccountSubmitting] = useState(false);

  /* ─── Inbox state ─── */
  const [inboxMessages, setInboxMessages] = useState([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  /* ═══════════ AUTH CHECK ═══════════ */
  useEffect(() => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (!token || !userStr) { navigate("/login"); return; }
    try {
      const userData = JSON.parse(userStr);
      if (userData.role !== 'technician') { navigate("/dashboard"); return; }
      fetchAllData();
    } catch (err) { navigate("/login"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  /* ═══════════ DATA FETCHERS ═══════════ */
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [pendingRes, activeRes, earningsRes] = await Promise.all([
        api.get('/repair-workflow/pending'),
        api.get('/repair-workflow/active'),
        api.get('/repair-workflow/technician/earnings')
      ]);

      const pending = pendingRes.data;
      const active = activeRes.data;
      const eData = earningsRes.data;
      const completedCount = eData.repairs?.length || 0;

      setPendingRequests(pending);
      setActiveRepairsList(active);
      setRecentRepairs([...active, ...(eData.repairs || [])].slice(0, 5));

      setDashStats({
        totalRepairs: pending.length + active.length + completedCount,
        pendingRequests: pending.length,
        activeRepairs: active.length,
        completedRepairs: completedCount,
        totalEarnings: eData.totalEarnings || 0,
        pendingPayouts: eData.pendingPayout || 0
      });
    } catch (err) { console.error("Error fetching data:", err); }
    finally { setLoading(false); }
  };

  const fetchPendingRequests = useCallback(async () => {
    try { const res = await api.get('/repair-workflow/pending'); setPendingRequests(res.data); }
    catch (e) { console.error(e); }
  }, []);

  const fetchActiveRepairs = useCallback(async () => {
    try { const res = await api.get('/repair-workflow/active'); setActiveRepairsList(res.data); }
    catch (e) { console.error(e); }
  }, []);

  const fetchEarnings = useCallback(async () => {
    try {
      const res = await api.get('/repair/technician/earnings');
      setEarningsRepairs(res.data.repairs);
      setEarningsStats(res.data.stats);
    } catch (e) { console.error(e); }
  }, []);

  /* ─── Fetch inbox ─── */
  const fetchInbox = useCallback(async () => {
    setInboxLoading(true);
    try {
      const res = await api.get('/users/inbox');
      setInboxMessages(res.data);
      setUnreadCount(res.data.filter(m => !m.isRead).length);
    } catch (e) { console.error('Error fetching inbox:', e); }
    finally { setInboxLoading(false); }
  }, []);

  /* ─── Close profile dropdown on outside click ─── */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /* ─── Refetch on tab change ─── */
  useEffect(() => {
    if (activeTab === 'pending') fetchPendingRequests();
    else if (activeTab === 'active') fetchActiveRepairs();
    else if (activeTab === 'earnings') fetchEarnings();
    else if (activeTab === 'inbox') fetchInbox();
    else if (activeTab === 'dashboard') fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  /* ═══════════ PENDING REQUESTS HANDLERS ═══════════ */
  const handleViewDetails = (request) => {
    setSelectedRequest(request); setShowModal(true);
    setEstimatedPrice(''); setTechnicianMessage('');
  };

  const handleProposePrice = async () => {
    if (!estimatedPrice || estimatedPrice <= 0) { alert('Please enter a valid price'); return; }
    try {
      await api.post(`/repair-workflow/${selectedRequest._id}/propose-price`, {
        estimatedPrice: parseFloat(estimatedPrice), technicianMessage
      });
      alert('Price proposed successfully!');
      setShowModal(false); setSelectedRequest(null); fetchPendingRequests();
    } catch (error) {
      alert(`Error: ${error.response?.data?.message || error.message || 'Server error'}`);
    }
  };

  const handleReject = async (requestId) => {
    if (!window.confirm('Are you sure you want to reject this request?')) return;
    try { await api.post(`/repair-workflow/${requestId}/reject`); alert('Request rejected'); fetchPendingRequests(); }
    catch (error) { alert('Error rejecting request'); }
  };

  /* ═══════════ ACTIVE REPAIRS HANDLERS ═══════════ */
  const handleMarkCompleted = async (repairId) => {
    if (!repairId || !/^[0-9a-fA-F]{24}$/.test(repairId)) { alert('Invalid repair ID'); return; }
    if (!window.confirm('Mark this repair as completed? An email and payment notification will be sent to the customer.')) return;
    try {
      await api.post('/repair-workflow/mark-completed', { repairId });
      alert('✅ Repair marked as completed! Email & payment notification sent to customer.');
    } catch (error) {
      alert('Error: ' + (error.response?.data?.message || error.message));
    } finally {
      fetchActiveRepairs();
    }
  };

  const handleStatusUpdate = async (repairId, currentStatus) => {
    if (!repairId || !/^[0-9a-fA-F]{24}$/.test(repairId)) { alert('Invalid repair ID'); return; }
    const statusMap = {
      'approved_by_user': 'in_progress',
      'in_progress': 'diagnosed',
      'diagnosed': 'repairing'
    };
    const nextStatus = statusMap[currentStatus];
    if (!nextStatus) { alert('Cannot update status further'); return; }
    const confirmMessages = {
      'approved_by_user': 'Start working on this repair?',
      'in_progress': 'Mark this repair as diagnosed? This means you have identified the issue.',
      'diagnosed': 'Start the actual repair work on this laptop?'
    };
    if (!window.confirm(confirmMessages[currentStatus] || 'Update status?')) return;
    try {
      await api.post(`/repair-workflow/${repairId}/update-status`, { status: nextStatus });
      alert('✅ Status updated successfully!');
    } catch (error) {
      console.error('Status update error:', error);
      alert('Error: ' + (error.response?.data?.message || error.response?.data?.error || error.message));
    } finally {
      fetchActiveRepairs();
    }
  };

  const getStatusInfo = (status) => {
    const m = {
      'price_proposed': { text: 'Waiting for Customer', color: '#f59e0b', icon: <FiClock /> },
      'approved_by_user': { text: 'Ready to Start', color: '#3b82f6', icon: <FiPlay /> },
      'in_progress': { text: 'In Progress', color: '#8b5cf6', icon: <FiTool /> },
      'diagnosed': { text: 'Diagnosed', color: '#06b6d4', icon: <FiSearch /> },
      'repairing': { text: 'Repairing', color: '#f97316', icon: <FiTool /> },
      'completed_by_technician': { text: 'Awaiting Payment', color: '#f97316', icon: <FiClock /> },
      'payment_completed': { text: 'Payment Received', color: '#10b981', icon: <FiCheckCircle /> },
      'repair_closed': { text: 'Closed', color: '#6b7280', icon: <FiLock /> }
    };
    return m[status] || { text: status, color: '#6b7280', icon: <FiActivity /> };
  };

  const getActionButton = (repair) => {
    if (repair.status === 'approved_by_user') {
      return (<motion.button className="ta-btn-start" onClick={() => handleStatusUpdate(repair._id, repair.status)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}><FiPlay /> Start Repair</motion.button>);
    }
    if (repair.status === 'in_progress') {
      return (<motion.button className="ta-btn-diagnose" onClick={() => handleStatusUpdate(repair._id, repair.status)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}><FiSearch /> Mark Diagnosed</motion.button>);
    }
    if (repair.status === 'diagnosed') {
      return (<motion.button className="ta-btn-start-repair" onClick={() => handleStatusUpdate(repair._id, repair.status)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}><FiTool /> Start Repairing</motion.button>);
    }
    if (repair.status === 'repairing') {
      return (<motion.button className="ta-btn-complete" onClick={() => handleMarkCompleted(repair._id)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}><FiCheck /> Mark Completed</motion.button>);
    }
    const si = getStatusInfo(repair.status);
    if (['price_proposed', 'completed_by_technician'].includes(repair.status)) {
      return (<div className="ta-status-info"><span style={{ color: si.color }}>{si.icon}</span><span>{si.text}</span></div>);
    }
    if (repair.status === 'payment_completed') {
      return (<div className="ta-status-info success"><FiCheckCircle /><span>Payment Received</span></div>);
    }
    return null;
  };

  const filteredRepairs = activeRepairsList.filter(r => repairFilter === 'all' || r.status === repairFilter);
  const activeStats = {
    total: activeRepairsList.length,
    waiting: activeRepairsList.filter(r => r.status === 'price_proposed').length,
    ready: activeRepairsList.filter(r => r.status === 'approved_by_user').length,
    inProgress: activeRepairsList.filter(r => r.status === 'in_progress').length,
    diagnosed: activeRepairsList.filter(r => r.status === 'diagnosed').length,
    repairing: activeRepairsList.filter(r => r.status === 'repairing').length,
    awaiting: activeRepairsList.filter(r => r.status === 'completed_by_technician').length,
    completed: activeRepairsList.filter(r => r.status === 'payment_completed').length
  };

  const FILTER_TABS = [
    { key: 'all', label: 'All', count: activeRepairsList.length },
    { key: 'price_proposed', label: 'Waiting', count: activeStats.waiting },
    { key: 'approved_by_user', label: 'Ready', count: activeStats.ready },
    { key: 'in_progress', label: 'In Progress', count: activeStats.inProgress },
    { key: 'diagnosed', label: 'Diagnosed', count: activeStats.diagnosed },
    { key: 'repairing', label: 'Repairing', count: activeStats.repairing },
    { key: 'completed_by_technician', label: 'Awaiting Pay', count: activeStats.awaiting },
  ];

  /* ═══════════ ACCOUNT REQUEST HANDLERS ═══════════ */
  const handleAccountRequest = async () => {
    if (!accountReason.trim()) { alert('Please provide a reason.'); return; }
    setAccountSubmitting(true);
    try {
      const res = await api.post('/users/account-request', {
        type: showAccountModal,
        reason: accountReason.trim()
      });
      alert(res.data.message);
      setShowAccountModal(null);
      setAccountReason('');
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting request');
    } finally { setAccountSubmitting(false); }
  };

  const handleMarkRead = async (notifId) => {
    try {
      await api.put(`/users/inbox/${notifId}/read`);
      setInboxMessages(prev => prev.map(m => m._id === notifId ? { ...m, isRead: true, status: 'read' } : m));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) { console.error('Error marking as read:', e); }
  };

  /* ═══════════ MISC ═══════════ */
  const handleLogout = () => { logout(); navigate("/login"); };

  const tabTitles = {
    dashboard: "Dashboard Overview",
    pending: "Pending Requests",
    active: "Active Repairs",
    earnings: "My Earnings",
    inbox: "Inbox"
  };

  const STAT_CARDS = [
    { key: "total", label: "Total Repairs", value: dashStats.totalRepairs, icon: <FiActivity />, color: "#6366f1" },
    { key: "pending", label: "Pending Requests", value: dashStats.pendingRequests, icon: <FiFileText />, color: "#f59e0b" },
    { key: "active", label: "Active Repairs", value: dashStats.activeRepairs, icon: <FiTool />, color: "#3b82f6" },
    { key: "completed", label: "Completed", value: dashStats.completedRepairs, icon: <FiCheckCircle />, color: "#10b981" },
    { key: "earnings", label: "Total Earnings", value: `₹${dashStats.totalEarnings.toLocaleString()}`, icon: <FiTrendingUp />, color: "#a855f7" },
    { key: "payouts", label: "Pending Payouts", value: `₹${dashStats.pendingPayouts.toLocaleString()}`, icon: <FiClock />, color: "#f97316" },
  ];

  const ACTIVE_STAT_CARDS = [
    { key: "total", label: "Total Active", value: activeStats.total, color: "#6366f1", icon: <FiActivity /> },
    { key: "waiting", label: "Waiting", value: activeStats.waiting, color: "#f59e0b", icon: <FiClock /> },
    { key: "ready", label: "Ready", value: activeStats.ready, color: "#3b82f6", icon: <FiPlay /> },
    { key: "progress", label: "In Progress", value: activeStats.inProgress, color: "#8b5cf6", icon: <FiTool /> },
    { key: "diagnosed", label: "Diagnosed", value: activeStats.diagnosed, color: "#06b6d4", icon: <FiSearch /> },
    { key: "repairing", label: "Repairing", value: activeStats.repairing, color: "#f97316", icon: <FiTool /> },
    { key: "awaiting", label: "Awaiting Pay", value: activeStats.awaiting, color: "#f97316", icon: <FiClock /> },
    { key: "done", label: "Completed", value: activeStats.completed, color: "#10b981", icon: <FiCheckCircle /> },
  ];

  const EARNINGS_STAT_CARDS = [
    { label: "Total Earnings", value: `₹${earningsStats.totalEarnings.toLocaleString()}`, icon: <FiTrendingUp />, color: "#10b981" },
    { label: "Pending Payouts", value: `₹${earningsStats.pendingPayouts.toLocaleString()}`, icon: <FiClock />, color: "#f59e0b" },
    { label: "Completed Repairs", value: earningsStats.completedRepairs, icon: <FiCheckCircle />, color: "#6366f1" },
  ];

  /* ═══════════ LOADING ═══════════ */
  if (loading) {
    return (
      <div className="tech-dashboard-wrapper">
        <div className="loading-container"><div className="spinner"></div><p>Loading dashboard...</p></div>
      </div>
    );
  }

  /* ═══════════ RENDER ═══════════ */
  return (
    <div className="tech-dashboard-wrapper">
      {/* ════════ SIDEBAR ════════ */}
      <motion.aside className="tech-sidebar" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 }}>
        <div className="tech-sidebar-header">
          <FiMonitor className="tech-sidebar-logo-icon" />
          <span>Technician Panel</span>
        </div>
        <nav className="tech-sidebar-nav">
          <div className="tech-nav-section-label">Main Menu</div>
          <ul>
            {TABS.map((tab) => (
              <li key={tab.key}
                className={activeTab === tab.key ? "active" : ""}
                onClick={() => setActiveTab(tab.key)}
              >
                <span className="tech-nav-icon">{tab.icon}</span>
                <span className="tech-nav-label">{tab.label}</span>
                {tab.key === 'pending' && dashStats.pendingRequests > 0 && <span className="tech-nav-badge">{dashStats.pendingRequests}</span>}
                {tab.key === 'active' && dashStats.activeRepairs > 0 && <span className="tech-nav-badge">{dashStats.activeRepairs}</span>}
                {tab.key === 'inbox' && unreadCount > 0 && <span className="tech-nav-badge">{unreadCount}</span>}
                {activeTab === tab.key && <motion.div className="tech-nav-indicator" layoutId="techActiveTab" />}
              </li>
            ))}
          </ul>
          <div className="tech-sidebar-divider"></div>
          <div className="tech-nav-section-label">Quick Access</div>
          <ul>
            <li onClick={() => navigate('/profile')}>
              <span className="tech-nav-icon"><FiUser /></span>
              <span className="tech-nav-label">Profile</span>
            </li>
          </ul>
          <div className="tech-sidebar-divider"></div>
          <button className="tech-logout-btn" onClick={handleLogout}>
            <FiLogOut /> Logout
          </button>
        </nav>
      </motion.aside>

      {/* ════════ MAIN CONTENT ════════ */}
      <div className="tech-dashboard-main">
        {/* Header */}
        <motion.header className="tech-dashboard-header" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <div className="tech-header-left">
            <h3>{tabTitles[activeTab]}</h3>
            <span className="tech-breadcrumb">Technician Panel / {tabTitles[activeTab]}</span>
          </div>
          {/* ═══ PROFILE DROPDOWN ═══ */}
          <div className="tech-header-right" ref={profileMenuRef}>
            <button className="tech-profile-btn" onClick={() => setShowProfileMenu(!showProfileMenu)}>
              <FiUser />
              <span>Account</span>
            </button>
            <AnimatePresence>
              {showProfileMenu && (
                <motion.div className="tech-profile-dropdown"
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <button className="tech-dropdown-item deactivate" onClick={() => { setShowProfileMenu(false); setShowAccountModal('deactivate'); }}>
                    <FiPower /> Deactivate Account
                  </button>
                  <button className="tech-dropdown-item delete" onClick={() => { setShowProfileMenu(false); setShowAccountModal('delete'); }}>
                    <FiTrash2 /> Delete Account
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.header>

        {/* Tab Content */}
        <div className="tech-dashboard-content">
          <AnimatePresence mode="wait">

            {/* ════════ DASHBOARD TAB ════════ */}
            {activeTab === "dashboard" && (
              <motion.div key="dashboard" className="tech-tab-panel" {...fadeUp}>
                {/* Stats */}
                <div className="tech-stats-grid">
                  {STAT_CARDS.map((card, i) => (
                    <motion.div key={card.key} className="tech-stat-card"
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{ y: -4, boxShadow: `0 12px 30px ${card.color}18` }}
                    >
                      <div className="tech-stat-icon-wrap" style={{ background: `${card.color}12`, color: card.color }}>{card.icon}</div>
                      <div className="tech-stat-content">
                        <span className="tech-stat-label">{card.label}</span>
                        <span className="tech-stat-value">{card.value}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Quick Actions */}
                <div className="tech-quick-actions">
                  <h3 className="tech-section-title">Quick Actions</h3>
                  <div className="tech-action-cards">
                    {[
                      { label: "View Pending Requests", icon: <FiFileText />, tab: "pending", color: "#6366f1", badge: dashStats.pendingRequests },
                      { label: "View Active Repairs", icon: <FiTool />, tab: "active", color: "#10b981", badge: dashStats.activeRepairs },
                      { label: "View Earnings", icon: <FiDollarSign />, tab: "earnings", color: "#a855f7" },
                    ].map((action, i) => (
                      <motion.button key={i} className="tech-action-card"
                        onClick={() => setActiveTab(action.tab)}
                        whileHover={{ y: -3, boxShadow: `0 10px 30px ${action.color}20` }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="tech-action-icon" style={{ background: `${action.color}12`, color: action.color }}>{action.icon}</div>
                        <span>{action.label}</span>
                        {action.badge > 0 && <span className="tech-action-badge" style={{ background: action.color }}>{action.badge}</span>}
                        <FiChevronRight className="tech-action-arrow" />
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Recent Repairs */}
                <div className="tech-recent-repairs">
                  <h3 className="tech-section-title">Recent Repairs</h3>
                  {recentRepairs.length === 0 ? (
                    <div className="tech-empty-state">
                      <div className="tech-empty-icon">📦</div>
                      <h4>No repairs yet</h4>
                      <p>Pending requests will appear here once you accept them</p>
                    </div>
                  ) : (
                    <div className="tech-data-table">
                      <div className="tech-table-header">
                        <div>ID</div><div>Customer</div><div>Laptop</div><div>Service</div><div>Price</div><div>Status</div>
                      </div>
                      {recentRepairs.map((repair, i) => (
                        <motion.div className="tech-table-row" key={repair._id}
                          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.06 }}
                          whileHover={{ backgroundColor: 'rgba(99, 102, 241, 0.04)' }}
                        >
                          <div className="tech-cell-id">#{repair._id.substring(0, 8)}</div>
                          <div>{repair.fullName}</div>
                          <div>{repair.laptopModel}</div>
                          <div>{repair.serviceType}</div>
                          <div className="tech-cell-price">₹{(repair.repairPrice || repair.estimatedPrice || 0).toLocaleString()}</div>
                          <div>
                            <span className={`tech-status-badge status-${repair.status.toLowerCase().replace(/\s+/g, '-').replace(/_/g, '-')}`}>
                              {repair.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ════════ PENDING REQUESTS TAB ════════ */}
            {activeTab === "pending" && (
              <motion.div key="pending" className="tech-tab-panel" {...fadeUp}>
                <div className="tech-panel-header">
                  <div className="tech-panel-header-left">
                    <FiFileText className="tech-panel-icon" />
                    <div>
                      <h2>Pending Repair Requests</h2>
                      <p className="tech-panel-subtitle">{pendingRequests.length} request{pendingRequests.length !== 1 ? 's' : ''} awaiting your review</p>
                    </div>
                  </div>
                </div>

                {pendingRequests.length === 0 ? (
                  <div className="tech-empty-state">
                    <div className="tech-empty-icon">📭</div>
                    <h4>No pending requests</h4>
                    <p>New repair requests from customers will appear here</p>
                  </div>
                ) : (
                  <motion.div className="tp-grid" variants={stagger} initial="initial" animate="animate">
                    {pendingRequests.map((request) => (
                      <motion.div key={request._id} className="tp-card" variants={fadeUp} whileHover={{ y: -4 }}>
                        <div className="tp-card-top">
                          <div>
                            <h3><FiMonitor style={{ marginRight: 8 }} />{request.laptopModel}</h3>
                            <span className="tp-service-tag">{request.serviceType}</span>
                          </div>
                        </div>
                        <div className="tp-card-body">
                          <div className="tp-info-row"><FiUser className="tp-info-icon" /><span><strong>Customer:</strong> {request.fullName}</span></div>
                          <div className="tp-info-row"><FiMail className="tp-info-icon" /><span><strong>Email:</strong> {request.email}</span></div>
                          <div className="tp-info-row"><FiAlertCircle className="tp-info-icon" /><span><strong>Issue:</strong> {request.issueDescription?.substring(0, 80)}{request.issueDescription?.length > 80 ? '...' : ''}</span></div>
                          <div className="tp-info-row"><FiCalendar className="tp-info-icon" /><span><strong>Preferred Date:</strong> {new Date(request.preferredDate).toLocaleDateString()}</span></div>
                        </div>
                        <div className="tp-card-actions">
                          <motion.button className="tp-btn-view" onClick={() => handleViewDetails(request)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}><FiEye /> View & Propose</motion.button>
                          <motion.button className="tp-btn-reject" onClick={() => handleReject(request._id)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}><FiX /> Reject</motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* ════════ ACTIVE REPAIRS TAB ════════ */}
            {activeTab === "active" && (
              <motion.div key="active" className="tech-tab-panel" {...fadeUp}>
                <div className="tech-panel-header">
                  <div className="tech-panel-header-left">
                    <FiTool className="tech-panel-icon" />
                    <div>
                      <h2>Active Repairs</h2>
                      <p className="tech-panel-subtitle">Manage and track your ongoing repair work</p>
                    </div>
                  </div>
                </div>

                {/* Mini Stats */}
                <div className="ta-stats-grid">
                  {ACTIVE_STAT_CARDS.map((card, i) => (
                    <motion.div key={card.key} className="ta-stat-card"
                      initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06 }} whileHover={{ y: -3 }}
                    >
                      <div className="ta-stat-icon" style={{ background: `${card.color}12`, color: card.color }}>{card.icon}</div>
                      <div className="ta-stat-info"><div className="ta-stat-value">{card.value}</div><div className="ta-stat-label">{card.label}</div></div>
                    </motion.div>
                  ))}
                </div>

                {/* Filters */}
                <div className="ta-filters">
                  {FILTER_TABS.map(tab => (
                    <button key={tab.key} className={`ta-filter-btn ${repairFilter === tab.key ? 'active' : ''}`} onClick={() => setRepairFilter(tab.key)}>
                      {tab.label} <span className="ta-filter-count">{tab.count}</span>
                    </button>
                  ))}
                </div>

                {/* Cards */}
                {filteredRepairs.length === 0 ? (
                  <div className="tech-empty-state">
                    <div className="tech-empty-icon">📭</div>
                    <h4>No repairs found</h4>
                    <p>{repairFilter === 'all' ? 'No active repairs at the moment' : 'No repairs in this status'}</p>
                  </div>
                ) : (
                  <motion.div className="ta-grid" variants={stagger} initial="initial" animate="animate">
                    {filteredRepairs.map((repair) => {
                      const si = getStatusInfo(repair.status);
                      return (
                        <motion.div key={repair._id} className="ta-card" variants={fadeUp} whileHover={{ y: -4 }}>
                          <div className="ta-card-top">
                            <div><h3>{repair.laptopModel}</h3><span className="ta-repair-id">#{repair._id.substring(0, 8)}</span></div>
                            <span className="ta-status-badge" style={{ background: `${si.color}12`, color: si.color }}>{si.icon} {si.text}</span>
                          </div>
                          <div className="ta-card-body">
                            <div className="ta-info-grid">
                              <div className="ta-info-item"><FiUser className="ta-ii" /><div><span className="ta-il">Customer</span><span className="ta-iv">{repair.fullName}</span></div></div>
                              <div className="ta-info-item"><FiMail className="ta-ii" /><div><span className="ta-il">Email</span><span className="ta-iv">{repair.email}</span></div></div>
                              <div className="ta-info-item"><FiTool className="ta-ii" /><div><span className="ta-il">Service</span><span className="ta-iv">{repair.serviceType}</span></div></div>
                              <div className="ta-info-item"><FiCalendar className="ta-ii" /><div><span className="ta-il">Date</span><span className="ta-iv">{new Date(repair.preferredDate).toLocaleDateString()}</span></div></div>
                              <div className="ta-info-item"><FiDollarSign className="ta-ii" /><div><span className="ta-il">Price</span><span className="ta-iv ta-price">₹{(repair.repairPrice || repair.estimatedPrice || 0).toLocaleString()}</span></div></div>
                              <div className="ta-info-item"><FiAlertCircle className="ta-ii" /><div><span className="ta-il">Issue</span><span className="ta-iv">{repair.issueDescription?.substring(0, 60)}{repair.issueDescription?.length > 60 ? '...' : ''}</span></div></div>
                            </div>
                          </div>
                          <div className="ta-card-footer">{getActionButton(repair)}</div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* ════════ EARNINGS TAB ════════ */}
            {activeTab === "earnings" && (
              <motion.div key="earnings" className="tech-tab-panel" {...fadeUp}>
                <div className="tech-panel-header">
                  <div className="tech-panel-header-left">
                    <FiDollarSign className="tech-panel-icon" />
                    <div>
                      <h2>My Earnings</h2>
                      <p className="tech-panel-subtitle">Track your repair earnings and payout status</p>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="te-stats-grid">
                  {EARNINGS_STAT_CARDS.map((card, i) => (
                    <motion.div key={i} className="te-stat-card"
                      initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }} whileHover={{ y: -4, boxShadow: `0 12px 30px ${card.color}18` }}
                    >
                      <div className="te-stat-icon" style={{ background: `${card.color}12`, color: card.color }}>{card.icon}</div>
                      <div className="te-stat-info">
                        <span className="te-stat-label">{card.label}</span>
                        <span className="te-stat-value">{card.value}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Table */}
                {earningsRepairs.length === 0 ? (
                  <div className="tech-empty-state">
                    <div className="tech-empty-icon">💰</div>
                    <h4>No earnings yet</h4>
                    <p>Complete repairs to start earning</p>
                  </div>
                ) : (
                  <div className="te-table-section">
                    <h3 className="tech-section-title"><FiDollarSign /> Earnings History</h3>
                    <div className="te-data-table">
                      <div className="te-table-header">
                        <div>ID</div><div>Customer</div><div>Laptop</div><div>Repair Price</div><div>Earnings (80%)</div><div>Payout</div><div>Date</div>
                      </div>
                      {earningsRepairs.map((repair, i) => (
                        <motion.div className="te-table-row" key={repair._id}
                          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          whileHover={{ backgroundColor: 'rgba(99, 102, 241, 0.04)' }}
                        >
                          <div className="te-cell-id">#{repair._id.slice(-6)}</div>
                          <div>{repair.customerId?.name || repair.fullName}</div>
                          <div>{repair.laptopModel}</div>
                          <div>₹{repair.repairPrice.toLocaleString()}</div>
                          <div className="te-cell-earnings">₹{repair.technicianEarnings.toLocaleString()}</div>
                          <div>
                            <span className={`te-payout-badge ${(repair.technicianPayoutStatus === 'paid' || repair.payoutStatus === 'paid') ? 'paid' : 'pending'}`}>
                              {(repair.technicianPayoutStatus === 'paid' || repair.payoutStatus === 'paid') ? '✓ Paid' : '⏳ Pending'}
                            </span>
                          </div>
                          <div>{new Date(repair.createdAt).toLocaleDateString()}</div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ════════ INBOX TAB ════════ */}
            {activeTab === "inbox" && (
              <motion.div key="inbox" className="tech-tab-panel" {...fadeUp}>
                <div className="tech-panel-header">
                  <div className="tech-panel-header-left">
                    <FiInbox className="tech-panel-icon" />
                    <div>
                      <h2>Inbox</h2>
                      <p className="tech-panel-subtitle">{unreadCount} unread message{unreadCount !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                </div>

                {inboxLoading ? (
                  <div className="tech-empty-state"><div className="tech-empty-icon">⏳</div><h4>Loading messages...</h4></div>
                ) : inboxMessages.length === 0 ? (
                  <div className="tech-empty-state">
                    <div className="tech-empty-icon">📭</div>
                    <h4>No messages</h4>
                    <p>You have no messages in your inbox</p>
                  </div>
                ) : (
                  <motion.div className="inbox-list" variants={stagger} initial="initial" animate="animate">
                    {inboxMessages.map((msg, i) => (
                      <motion.div key={msg._id}
                        className={`inbox-card ${msg.isRead ? 'read' : 'unread'}`}
                        variants={fadeUp}
                        whileHover={{ y: -2 }}
                      >
                        <div className="inbox-card-header">
                          <div className="inbox-type-badge" data-type={msg.type}>
                            {msg.type?.includes('deactivate') ? <FiPower /> : msg.type?.includes('delete') ? <FiTrash2 /> : <FiMail />}
                            <span>{msg.type?.replace(/_/g, ' ').replace(/account /i, '') || 'Notification'}</span>
                          </div>
                          <span className="inbox-date">{new Date(msg.createdAt).toLocaleDateString()} {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="inbox-message">{msg.message}</p>
                        {!msg.isRead && (
                          <motion.button className="inbox-mark-read" onClick={() => handleMarkRead(msg._id)}
                            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                          >
                            <FiCheck /> Mark as Read
                          </motion.button>
                        )}
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        <footer className="tech-dashboard-footer">© 2026 Lapstore. All rights reserved.</footer>
      </div>

      {/* ════════ PRICE PROPOSAL MODAL ════════ */}
      <AnimatePresence>
        {showModal && selectedRequest && (
          <motion.div className="tp-modal-overlay" onClick={() => setShowModal(false)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div className="tp-modal" onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <button className="tp-modal-close" onClick={() => setShowModal(false)}><FiX /></button>
              <h2>Repair Request Details</h2>
              <div className="tp-modal-details">
                <div className="tp-modal-info-grid">
                  <div className="tp-modal-field"><span className="tp-field-label">Laptop Model</span><span className="tp-field-value">{selectedRequest.laptopModel}</span></div>
                  <div className="tp-modal-field"><span className="tp-field-label">Service Type</span><span className="tp-field-value">{selectedRequest.serviceType}</span></div>
                  <div className="tp-modal-field"><span className="tp-field-label">Customer</span><span className="tp-field-value">{selectedRequest.fullName}</span></div>
                  <div className="tp-modal-field"><span className="tp-field-label">Email</span><span className="tp-field-value">{selectedRequest.email}</span></div>
                  <div className="tp-modal-field"><span className="tp-field-label">Preferred Date</span><span className="tp-field-value">{new Date(selectedRequest.preferredDate).toLocaleDateString()}</span></div>
                </div>
                <div className="tp-modal-issue">
                  <span className="tp-field-label">Issue Description</span>
                  <p>{selectedRequest.issueDescription}</p>
                </div>
                {selectedRequest.issueImages?.length > 0 && (
                  <div className="tp-modal-images">
                    <span className="tp-field-label">Attached Images</span>
                    <div className="tp-images-grid">
                      {selectedRequest.issueImages.map((img, idx) => (<img key={idx} src={`${API_URL}/${img}`} alt={`Issue ${idx + 1}`} />))}
                    </div>
                  </div>
                )}
                {selectedRequest.issueVideo && (
                  <div className="tp-modal-video">
                    <span className="tp-field-label">Video</span>
                    <video controls width="100%"><source src={`${API_URL}${selectedRequest.issueVideo}`} type="video/mp4" /></video>
                  </div>
                )}
                <div className="tp-price-form">
                  <div className="tp-form-group">
                    <label><FiDollarSign /> Estimated Repair Price (₹)</label>
                    <input type="number" value={estimatedPrice} onChange={(e) => setEstimatedPrice(e.target.value)} placeholder="Enter price" min="0" />
                  </div>
                  <div className="tp-form-group">
                    <label><FiSend /> Message to Customer</label>
                    <textarea value={technicianMessage} onChange={(e) => setTechnicianMessage(e.target.value)} placeholder="Optional message about the repair" rows="3" />
                  </div>
                </div>
                <div className="tp-modal-actions">
                  <motion.button className="tp-btn-approve" onClick={handleProposePrice} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}><FiSend /> Approve & Propose Price</motion.button>
                  <motion.button className="tp-btn-cancel" onClick={() => setShowModal(false)} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>Cancel</motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════════ ACCOUNT REQUEST MODAL ════════ */}
      <AnimatePresence>
        {showAccountModal && (
          <motion.div className="tp-modal-overlay" onClick={() => { setShowAccountModal(null); setAccountReason(''); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div className="tp-modal account-modal" onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <button className="tp-modal-close" onClick={() => { setShowAccountModal(null); setAccountReason(''); }}><FiX /></button>
              <div className={`account-modal-icon ${showAccountModal}`}>
                {showAccountModal === 'deactivate' ? <FiPower /> : <FiTrash2 />}
              </div>
              <h2>{showAccountModal === 'deactivate' ? 'Deactivate Account' : 'Delete Account'}</h2>
              <p className="account-modal-desc">
                {showAccountModal === 'deactivate'
                  ? 'Your account will be temporarily deactivated. You won\'t receive new repair requests until reactivated.'
                  : 'Your account will be permanently deleted. This action cannot be undone.'}
              </p>
              <div className="tp-form-group">
                <label>{showAccountModal === 'deactivate' ? <FiPower /> : <FiTrash2 />} Reason for {showAccountModal === 'deactivate' ? 'deactivation' : 'deletion'}</label>
                <textarea
                  value={accountReason}
                  onChange={(e) => setAccountReason(e.target.value)}
                  placeholder={`Please explain why you want to ${showAccountModal} your account...`}
                  rows="4"
                />
              </div>
              <div className="tp-modal-actions">
                <motion.button
                  className={`tp-btn-approve ${showAccountModal === 'delete' ? 'danger' : 'warning'}`}
                  onClick={handleAccountRequest}
                  disabled={accountSubmitting || !accountReason.trim()}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  {accountSubmitting ? 'Submitting...' : <><FiSend /> Submit Request</>}
                </motion.button>
                <motion.button className="tp-btn-cancel" onClick={() => { setShowAccountModal(null); setAccountReason(''); }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >Cancel</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TechnicianDashboard;
