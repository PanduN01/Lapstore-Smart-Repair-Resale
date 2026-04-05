import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiShoppingCart, FiTool, FiInbox, FiNavigation, FiCreditCard, FiMessageCircle, FiMail, FiDollarSign, FiArrowLeft, FiUser, FiChevronRight, FiPackage, FiTruck, FiCheckCircle, FiClock, FiSearch, FiActivity, FiDownload, FiMonitor, FiStar } from "react-icons/fi";
import api from '../config/api';
import { generatePaymentReceipt } from '../utils/pdfGenerator';
import "./Dashboard.css";

const TABS = [
  { key: "orders", label: "My Orders", icon: <FiShoppingCart />, emoji: "🛒" },
  { key: "bookings", label: "My Bookings", icon: <FiTool />, emoji: "🔧" },
  { key: "inbox", label: "Inbox", icon: <FiInbox />, emoji: "📥" },
  { key: "track", label: "Track Status", icon: <FiNavigation />, emoji: "📍" },
  { key: "payments", label: "Payments", icon: <FiCreditCard />, emoji: "💳" },
  { key: "reviews", label: "Reviews", icon: <FiStar />, emoji: "⭐" },
];

const QUICK_LINKS = [
  { label: "My Chats", icon: <FiMessageCircle />, emoji: "💬", path: "/my-inquiries" },
  { label: "Buyer Inquiries", icon: <FiMail />, emoji: "📩", path: "/seller-inquiries" },
  { label: "My Wallet", icon: <FiDollarSign />, emoji: "💰", path: "/wallet" },
];

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.35 }
};

const stagger = {
  animate: { transition: { staggerChildren: 0.08 } }
};

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("orders");
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [, setNotifications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ serviceType: 'general', rating: 5, title: '', text: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();

  const fetchUserProfile = useCallback(async () => {
    try {
      const res = await api.get('/users/profile');
      setProfileCompletion(res.data.profileCompletion || 0);
    } catch (err) {
      console.error("Error fetching user profile:", err);
      if (err.response?.status === 401) navigate('/login');
    }
  }, [navigate]);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) { setLoading(false); return; }
      const user = JSON.parse(userStr);
      const res = await api.get(`/repairs/user/${user.email}`);
      setBookings(res.data);
    } catch (err) {
      console.error("Error fetching bookings:", err);
    } finally { setLoading(false); }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) { setLoading(false); return; }
      const user = JSON.parse(userStr);
      const res = await api.get(`/orders/user/${user.email}`);
      setOrders(res.data);
    } catch (err) {
      console.error("Error fetching orders:", err);
    } finally { setLoading(false); }
  }, []);

  const fetchInbox = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/user/inbox');
      setNotifications(res.data);
    } catch (error) {
      console.error('Error fetching inbox:', error);
    } finally { setLoading(false); }
  }, []);

  const fetchPaymentHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/payment/history');
      setPayments(res.data);
    } catch (error) {
      console.error('Error fetching payment history:', error);
    } finally { setLoading(false); }
  }, []);

  const fetchMyReviews = useCallback(async () => {
    try {
      const res = await api.get('/reviews/my-reviews');
      setMyReviews(res.data || []);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    }
  }, []);

  const submitReview = async () => {
    if (!reviewForm.text.trim()) { alert('Please write your review'); return; }
    setReviewSubmitting(true);
    try {
      const res = await api.post('/reviews', reviewForm);
      alert(res.data.message || 'Review submitted!');
      setReviewForm({ serviceType: 'general', rating: 5, title: '', text: '' });
      fetchMyReviews();
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting review');
    } finally { setReviewSubmitting(false); }
  };

  // eslint-disable-next-line no-unused-vars
  const handleAcceptRepair = useCallback(async (notificationId) => {
    if (!window.confirm('Accept this repair and proceed with the service?')) return;
    try {
      await api.post(`/user/inbox/${notificationId}/accept`);
      alert('Repair approved! Check My Bookings for details.');
      fetchInbox();
    } catch (error) { alert('Error approving repair'); }
  }, [fetchInbox]);

  // eslint-disable-next-line no-unused-vars
  const handleCancelRepair = useCallback(async (notificationId) => {
    if (!window.confirm('Cancel this repair request?')) return;
    try {
      await api.post(`/user/inbox/${notificationId}/cancel`);
      alert('Repair cancelled');
      fetchInbox();
    } catch (error) { alert('Error cancelling repair'); }
  }, [fetchInbox]);

  useEffect(() => {
    fetchOrders();
    fetchBookings();
    fetchUserProfile();
    const handleFocus = () => fetchUserProfile();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchOrders, fetchBookings, fetchUserProfile]);

  useEffect(() => {
    if (activeTab === "bookings") fetchBookings();
    else if (activeTab === "orders") fetchOrders();
    else if (activeTab === "inbox") fetchInbox();
    else if (activeTab === "payments") fetchPaymentHistory();
    else if (activeTab === "reviews") fetchMyReviews();
    fetchUserProfile();
  }, [activeTab, fetchBookings, fetchOrders, fetchInbox, fetchPaymentHistory, fetchMyReviews, fetchUserProfile]);

  const orderSteps = [
    { key: 'Order Placed', label: 'Placed', icon: <FiPackage /> },
    { key: 'Processing', label: 'Processing', icon: <FiSearch /> },
    { key: 'Shipped', label: 'Shipped', icon: <FiTruck /> },
    { key: 'Out for Delivery', label: 'Delivery', icon: <FiNavigation /> },
    { key: 'Delivered', label: 'Delivered', icon: <FiCheckCircle /> }
  ];

  const repairSteps = [
    { key: 'pending', label: 'Pending', icon: <FiClock /> },
    { key: 'in_progress', label: 'In Progress', icon: <FiActivity /> },
    { key: 'diagnosed', label: 'Diagnosed', icon: <FiSearch /> },
    { key: 'repairing', label: 'Repairing', icon: <FiTool /> },
    { key: 'repair_closed', label: 'Completed', icon: <FiCheckCircle /> }
  ];

  const getRepairProgressPercentage = (status) => {
    const s = (status || '').toLowerCase().replace(/\s+/g, '_');
    const p = {
      'pending': 10,
      'approved': 20,
      'in_progress': 40,
      'price_proposed': 40,
      'price_accepted': 50,
      'diagnosed': 60,
      'repairing': 70,
      'repair_in_progress': 70,
      'completed': 90,
      'repair_completed': 90,
      'payment_pending': 95,
      'payment_completed': 100,
      'repair_closed': 100,
      'cancelled': 100,
      'rejected': 100
    };
    return p[s] || 0;
  };

  const getOrderProgress = (order) => {
    const statusMap = {
      'pending': 0, 'order placed': 0, 'order_placed': 0,
      'processing': 1,
      'shipped': 2,
      'out for delivery': 3, 'out_for_delivery': 3,
      'delivered': 4
    };
    const statusKey = (order.status || '').toLowerCase().trim();
    if (statusMap[statusKey] !== undefined) return statusMap[statusKey];
    // Fallback to trackingSteps if available
    if (order.trackingSteps?.length > 0) {
      const idx = order.trackingSteps.findIndex(s => !s.completed);
      return idx === -1 ? order.trackingSteps.length - 1 : Math.max(0, idx - 1);
    }
    return 0;
  };

  const getRepairProgress = (booking) => getRepairProgressPercentage(booking.status);

  const tabTitles = { orders: "My Orders", bookings: "My Bookings", inbox: "Inbox", payments: "Payment History", track: "Track Order & Repair" };

  return (
    <div className={`dashboard-wrapper ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <motion.aside className="sidebar" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 }}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <FiMonitor className="sidebar-logo-icon" />
            {!sidebarCollapsed && <span>Lapstore</span>}
          </div>
          <button className="sidebar-toggle" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
            <FiChevronRight className={`toggle-icon ${sidebarCollapsed ? 'collapsed' : ''}`} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">{!sidebarCollapsed && 'Main Menu'}</div>
          <ul>
            {TABS.map((tab) => (
              <li key={tab.key}
                className={activeTab === tab.key ? "active" : ""}
                onClick={() => setActiveTab(tab.key)}
              >
                <span className="nav-icon">{tab.icon}</span>
                {!sidebarCollapsed && <span className="nav-label">{tab.label}</span>}
                {activeTab === tab.key && <motion.div className="nav-active-indicator" layoutId="activeTab" />}
              </li>
            ))}
          </ul>

          <div className="nav-divider"></div>
          <div className="nav-section-label">{!sidebarCollapsed && 'Quick Access'}</div>
          <ul>
            {QUICK_LINKS.map((link) => (
              <li key={link.path} onClick={() => navigate(link.path)}>
                <span className="nav-icon">{link.icon}</span>
                {!sidebarCollapsed && <span className="nav-label">{link.label}</span>}
              </li>
            ))}
          </ul>
        </nav>
      </motion.aside>

      <div className="dashboard-main">

        <motion.header className="dashboard-header"
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="header-left">
            <h3>{tabTitles[activeTab]}</h3>
            <span className="header-breadcrumb">Dashboard / {tabTitles[activeTab]}</span>
          </div>
          <motion.button className="back-link"
            onClick={() => navigate("/")}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <FiArrowLeft /> Back to Shop
          </motion.button>
        </motion.header>


        <motion.div className="profile-completion-banner"
          onClick={() => navigate("/profile-progress")}
          whileHover={{ scale: 1.005 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="banner-content">
            <div className="banner-avatar">
              <FiUser />
            </div>
            <div className="banner-text">
              <span className="banner-title">Profile Completion: {profileCompletion}%</span>
              {profileCompletion < 100 && <span className="banner-action">Click to complete your profile →</span>}
            </div>
            <div className="banner-percentage">{profileCompletion}%</div>
          </div>
          <div className="banner-progress">
            <motion.div className="banner-progress-fill"
              initial={{ width: 0 }}
              animate={{ width: `${profileCompletion}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
        </motion.div>


        <div className="dashboard-content">
          <AnimatePresence mode="wait">
            {activeTab === "orders" && (
              <motion.div key="orders" className="tab-panel" {...fadeUp}>
                <div className="panel-header">
                  <div className="panel-header-left">
                    <FiShoppingCart className="panel-icon" />
                    <div>
                      <h2>Laptop Purchase Orders</h2>
                      <p className="panel-subtitle">{orders.length} order{orders.length !== 1 ? 's' : ''} total</p>
                    </div>
                  </div>
                </div>

                {loading ? (
                  <div className="loading-state"><div className="spinner"></div><p>Loading orders...</p></div>
                ) : orders.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">🛒</div>
                    <h3>No orders yet</h3>
                    <p>Start shopping for premium laptops</p>
                    <motion.button onClick={() => navigate('/shop-laptops')} className="action-btn primary"
                      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    >
                      <FiShoppingCart /> Start Shopping
                    </motion.button>
                  </div>
                ) : (
                  <motion.div className="data-table" variants={stagger} initial="initial" animate="animate">
                    <div className="table-header">
                      <div>Order ID</div><div>Date</div><div>Items</div><div>Total</div><div>Status</div>
                    </div>
                    {orders.map((order) => (
                      <motion.div className="table-row" key={order._id} variants={fadeUp}
                        whileHover={{ backgroundColor: 'rgba(99, 102, 241, 0.04)' }}
                      >
                        <div className="cell-id">#{order._id.substring(0, 8)}</div>
                        <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                        <div>{order.items.map((item, idx) => (
                          <div key={idx} className="order-item-chip">{item.quantity}x {item.model}</div>
                        ))}</div>
                        <div className="cell-amount">₹{order.totalAmount.toLocaleString()}</div>
                        <div><span className={`status-badge status-${order.status.toLowerCase()}`}>{order.status}</span></div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}

            {activeTab === "bookings" && (
              <motion.div key="bookings" className="tab-panel" {...fadeUp}>
                <div className="panel-header">
                  <div className="panel-header-left">
                    <FiTool className="panel-icon" />
                    <div>
                      <h2>Your Repair Bookings</h2>
                      <p className="panel-subtitle">{bookings.length} booking{bookings.length !== 1 ? 's' : ''} total</p>
                    </div>
                  </div>
                </div>

                {loading ? (
                  <div className="loading-state"><div className="spinner"></div><p>Loading bookings...</p></div>
                ) : bookings.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">🔧</div>
                    <h3>No repair bookings yet</h3>
                    <p>Book a repair for your laptop</p>
                    <motion.button onClick={() => navigate('/book-repair')} className="action-btn primary"
                      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    >
                      <FiTool /> Book a Repair
                    </motion.button>
                  </div>
                ) : (
                  <motion.div className="data-table" variants={stagger} initial="initial" animate="animate">
                    <div className="table-header">
                      <div>Booking ID</div><div>Date</div><div>Laptop Model</div><div>Service Type</div><div>Status</div>
                    </div>
                    {bookings.map((booking) => (
                      <motion.div className="table-row" key={booking._id} variants={fadeUp}
                        whileHover={{ backgroundColor: 'rgba(99, 102, 241, 0.04)' }}
                      >
                        <div className="cell-id">#{booking._id.substring(0, 8)}</div>
                        <div>{new Date(booking.createdAt).toLocaleDateString()}</div>
                        <div>{booking.laptopModel}</div>
                        <div>{booking.serviceType}</div>
                        <div><span className={`status-badge status-${booking.status.toLowerCase().replace(' ', '-')}`}>{booking.status}</span></div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}

            {activeTab === "inbox" && (
              <motion.div key="inbox" className="tab-panel" {...fadeUp}>
                <div className="panel-header">
                  <div className="panel-header-left">
                    <FiInbox className="panel-icon" />
                    <div>
                      <h2>Inbox</h2>
                      <p className="panel-subtitle">Use the dedicated inbox pages below</p>
                    </div>
                  </div>
                </div>

                <div className="inbox-cards">
                  {[
                    { icon: "💰", title: "Sell Requests", desc: "View and manage your sell request notifications", path: "/sell-inbox", color: "#f59e0b" },
                    { icon: "🔧", title: "Repair Notifications", desc: "Check updates on your repair bookings", path: "/inbox", color: "#3b82f6" },
                  ].map((item, i) => (
                    <motion.div key={i} className="inbox-action-card"
                      onClick={() => navigate(item.path)}
                      whileHover={{ y: -4, boxShadow: `0 12px 30px ${item.color}20` }}
                      whileTap={{ scale: 0.98 }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1, duration: 0.4 }}
                    >
                      <div className="inbox-card-icon" style={{ background: `${item.color}15`, color: item.color }}>{item.icon}</div>
                      <div className="inbox-card-text">
                        <h3>{item.title}</h3>
                        <p>{item.desc}</p>
                      </div>
                      <FiChevronRight className="inbox-card-arrow" />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === "track" && (
              <motion.div key="track" className="tab-panel" {...fadeUp}>
                <div className="panel-header">
                  <div className="panel-header-left">
                    <FiNavigation className="panel-icon" />
                    <div>
                      <h2>Track Your Order & Repair Status</h2>
                      <p className="panel-subtitle">Real-time tracking of all your orders and repairs</p>
                    </div>
                  </div>
                </div>


                {orders.length > 0 && (
                  <div className="track-category">
                    <h3 className="category-title"><FiShoppingCart /> Laptop Orders</h3>
                    <div className="track-cards">
                      {orders.map((order, i) => {
                        const progress = getOrderProgress(order);
                        return (
                          <motion.div key={order._id}
                            className={`track-card ${selectedOrder === order._id ? 'selected' : ''}`}
                            onClick={() => setSelectedOrder(selectedOrder === order._id ? null : order._id)}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                            whileHover={{ y: -3 }}
                          >
                            <div className="track-card-header">
                              <span className="track-id">Order #{order._id.substring(0, 8)}</span>
                              <span className={`status-badge status-${order.status.toLowerCase()}`}>{order.status}</span>
                            </div>
                            <div className="track-card-items">
                              {order.items.map((item, idx) => (
                                <span key={idx}>{item.quantity}x {item.model}</span>
                              ))}
                            </div>
                            <div className="track-progress">
                              <div className="track-progress-bar">
                                <motion.div className="track-progress-fill"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${(progress / (orderSteps.length - 1)) * 100}%` }}
                                  transition={{ duration: 0.8, ease: "easeOut" }}
                                />
                              </div>
                              <div className="track-steps">
                                {orderSteps.map((step, index) => (
                                  <div key={step.key} className={`track-step ${index <= progress ? 'completed' : ''}`}>
                                    <div className="step-dot">{step.icon}</div>
                                    <span>{step.label}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}


                {bookings.length > 0 && (
                  <div className="track-category">
                    <h3 className="category-title"><FiTool /> Repair Bookings</h3>
                    <div className="track-cards">
                      {bookings.map((booking, i) => {
                        const progress = getRepairProgress(booking);
                        return (
                          <motion.div key={booking._id}
                            className={`track-card ${selectedBooking === booking._id ? 'selected' : ''}`}
                            onClick={() => setSelectedBooking(selectedBooking === booking._id ? null : booking._id)}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                            whileHover={{ y: -3 }}
                          >
                            <div className="track-card-header">
                              <span className="track-id">Repair #{booking._id.substring(0, 8)}</span>
                              <span className={`status-badge status-${booking.status.toLowerCase().replace(' ', '-')}`}>{booking.status}</span>
                            </div>
                            <div className="track-card-details">
                              <span>{booking.laptopModel}</span>
                              <span>{booking.serviceType}</span>
                              <span className="last-updated">Updated: {booking.updatedAt ? new Date(booking.updatedAt).toLocaleDateString() : 'N/A'}</span>
                            </div>
                            <div className="track-progress">
                              <div className="progress-info">
                                <span>Status: {(booking.status || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
                                <span className="progress-pct">{progress}%</span>
                              </div>
                              <div className="track-progress-bar repair">
                                <motion.div className="track-progress-fill"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${progress}%` }}
                                  transition={{ duration: 0.8, ease: "easeOut" }}
                                />
                              </div>
                              <div className="track-steps">
                                {repairSteps.map((step) => (
                                  <div key={step.key} className={`track-step ${getRepairProgressPercentage(step.key) <= progress ? 'completed' : ''}`}>
                                    <div className="step-dot">{step.icon}</div>
                                    <span>{step.label}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {orders.length === 0 && bookings.length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">📍</div>
                    <h3>Nothing to track yet</h3>
                    <p>Place an order or book a repair to track its progress</p>
                    <motion.button onClick={() => navigate("/")} className="action-btn primary"
                      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    >Start Shopping</motion.button>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "payments" && (
              <motion.div key="payments" className="tab-panel" {...fadeUp}>
                <div className="panel-header">
                  <div className="panel-header-left">
                    <FiCreditCard className="panel-icon" />
                    <div>
                      <h2>Payment History</h2>
                      <p className="panel-subtitle">View all your completed payments and download receipts</p>
                    </div>
                  </div>
                </div>

                {loading ? (
                  <div className="loading-state"><div className="spinner"></div><p>Loading payments...</p></div>
                ) : payments.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">💳</div>
                    <h3>No payment history</h3>
                    <p>Your completed payments will appear here</p>
                    <motion.button onClick={() => navigate('/shop-laptops')} className="action-btn primary"
                      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    >
                      <FiShoppingCart /> Start Shopping
                    </motion.button>
                  </div>
                ) : (
                  <motion.div className="payments-grid" variants={stagger} initial="initial" animate="animate">
                    {payments.map((payment) => (
                      <motion.div key={payment._id} className="payment-card" variants={fadeUp}
                        whileHover={{ y: -4 }}
                      >
                        <div className="payment-header">
                          <div className="payment-type-badge">
                            {payment.paymentType === 'repair' ? '🔧 Repair' : '💻 Purchase'}
                          </div>
                          <span className={`status-badge status-${payment.paymentStatus}`}>
                            {payment.paymentStatus.toUpperCase()}
                          </span>
                        </div>

                        <div className="payment-body">
                          <div className="payment-info">
                            <div className="info-row">
                              <span className="label">Payment ID:</span>
                              <span className="value">{payment._id.substring(0, 12)}...</span>
                            </div>
                            {payment.transactionId && (
                              <div className="info-row">
                                <span className="label">Transaction ID:</span>
                                <span className="value">{payment.transactionId}</span>
                              </div>
                            )}
                            <div className="info-row">
                              <span className="label">Date:</span>
                              <span className="value">
                                {new Date(payment.createdAt).toLocaleDateString('en-IN', {
                                  year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                                })}
                              </span>
                            </div>
                            {payment.laptopName && (
                              <div className="info-row"><span className="label">Item:</span><span className="value">{payment.laptopName}</span></div>
                            )}
                            {payment.serviceType && (
                              <div className="info-row"><span className="label">Service:</span><span className="value">{payment.serviceType}</span></div>
                            )}
                            {payment.technicianName && payment.paymentType === 'repair' && (
                              <div className="info-row"><span className="label">Technician:</span><span className="value">{payment.technicianName}</span></div>
                            )}
                            <div className="info-row"><span className="label">Method:</span><span className="value">{payment.paymentMethod}</span></div>
                            <div className="info-row amount-row">
                              <span className="label">Amount Paid:</span>
                              <span className="value amount">₹{payment.amount.toLocaleString('en-IN')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="payment-footer">
                          <motion.button onClick={() => generatePaymentReceipt(payment)} className="action-btn download"
                            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                          >
                            <FiDownload /> Download Receipt
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>


            {/* ═══ REVIEWS TAB ═══ */}
            {activeTab === "reviews" && (
              <motion.div {...fadeUp}>
                <div className="section-header">
                  <h2>⭐ Write a Review</h2>
                  <p className="section-desc">Share your experience with Lapstore</p>
                </div>

                {/* Review Form */}
                <motion.div className="order-card" style={{ padding: '28px', marginBottom: '28px' }} {...fadeUp}>
                  <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem', fontWeight: 700 }}>Submit a Review</h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Service Type</label>
                      <select
                        value={reviewForm.serviceType}
                        onChange={e => setReviewForm({ ...reviewForm, serviceType: e.target.value })}
                        style={{
                          width: '100%', padding: '10px 14px', borderRadius: '10px',
                          background: 'var(--bg-tertiary)', color: 'var(--text-primary)',
                          border: '1px solid var(--border-color)', fontSize: '14px'
                        }}
                      >
                        <option value="general">⭐ General</option>
                        <option value="repair">🔧 Repair Service</option>
                        <option value="purchase">💻 Laptop Purchase</option>
                        <option value="sell">💰 Sell Laptop</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Rating</label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer', padding: '4px',
                              fontSize: '28px', color: star <= reviewForm.rating ? '#f59e0b' : 'var(--border-color)',
                              transition: 'transform 0.2s',
                              transform: star <= reviewForm.rating ? 'scale(1.1)' : 'scale(1)'
                            }}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Title (optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Great repair service!"
                        maxLength={100}
                        value={reviewForm.title}
                        onChange={e => setReviewForm({ ...reviewForm, title: e.target.value })}
                        style={{
                          width: '100%', padding: '10px 14px', borderRadius: '10px',
                          background: 'var(--bg-tertiary)', color: 'var(--text-primary)',
                          border: '1px solid var(--border-color)', fontSize: '14px'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Your Review *</label>
                      <textarea
                        placeholder="Tell us about your experience..."
                        maxLength={500}
                        rows={4}
                        value={reviewForm.text}
                        onChange={e => setReviewForm({ ...reviewForm, text: e.target.value })}
                        style={{
                          width: '100%', padding: '12px 14px', borderRadius: '10px',
                          background: 'var(--bg-tertiary)', color: 'var(--text-primary)',
                          border: '1px solid var(--border-color)', fontSize: '14px',
                          resize: 'vertical', fontFamily: 'inherit'
                        }}
                      />
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', float: 'right' }}>
                        {reviewForm.text.length}/500
                      </span>
                    </div>

                    <motion.button
                      onClick={submitReview}
                      disabled={reviewSubmitting || !reviewForm.text.trim()}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      style={{
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        color: 'white', border: 'none', padding: '12px 28px',
                        borderRadius: '10px', fontWeight: 700, fontSize: '14px',
                        cursor: reviewSubmitting ? 'wait' : 'pointer',
                        opacity: reviewSubmitting || !reviewForm.text.trim() ? 0.6 : 1,
                        alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px'
                      }}
                    >
                      {reviewSubmitting ? '⏳ Submitting...' : '✍️ Submit Review'}
                    </motion.button>
                  </div>
                </motion.div>

                {/* My Reviews List */}
                <div className="section-header" style={{ marginTop: '32px' }}>
                  <h2>📋 My Reviews</h2>
                </div>

                {myReviews.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">📝</span>
                    <p>You haven't written any reviews yet</p>
                    <p className="empty-hint">Submit your first review above!</p>
                  </div>
                ) : (
                  <motion.div variants={stagger} initial="initial" animate="animate">
                    {myReviews.map(review => (
                      <motion.div key={review._id} className="order-card" variants={fadeUp}
                        style={{ padding: '20px 24px', marginBottom: '16px' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            {Array.from({ length: review.rating }, (_, i) => (
                              <span key={i} style={{ color: '#f59e0b', fontSize: '16px' }}>★</span>
                            ))}
                            {Array.from({ length: 5 - review.rating }, (_, i) => (
                              <span key={i} style={{ color: 'var(--border-color)', fontSize: '16px' }}>★</span>
                            ))}
                          </div>
                          <span style={{
                            padding: '3px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
                            background: review.status === 'approved' ? 'rgba(16, 185, 129, 0.15)' : review.status === 'rejected' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                            color: review.status === 'approved' ? '#10b981' : review.status === 'rejected' ? '#ef4444' : '#f59e0b'
                          }}>
                            {review.status === 'approved' ? '✅ Approved' : review.status === 'rejected' ? '❌ Rejected' : '⏳ Pending'}
                          </span>
                        </div>
                        {review.title && <h4 style={{ margin: '0 0 4px', fontWeight: 700 }}>{review.title}</h4>}
                        <p style={{ margin: '0 0 8px', color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>{review.text}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', opacity: 0.7 }}>
                            {review.serviceType === 'repair' ? '🔧 Repair' : review.serviceType === 'purchase' ? '💻 Purchase' : review.serviceType === 'sell' ? '💰 Sell' : '⭐ General'}
                          </span>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', opacity: 0.6 }}>
                            {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}


        <footer className="dashboard-footer">
          © 2026 Lapstore. All rights reserved.
        </footer>
      </div>
    </div>
  );
};

export default Dashboard;