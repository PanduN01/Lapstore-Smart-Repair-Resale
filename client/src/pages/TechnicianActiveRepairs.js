import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiPlay, FiCheck, FiClock, FiTool, FiCheckCircle, FiLock, FiUser, FiMail, FiCalendar, FiDollarSign, FiAlertCircle, FiActivity, FiSearch } from 'react-icons/fi';
import api from '../config/api';
import './TechnicianActiveRepairs.css';

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

const TechnicianActiveRepairs = () => {
  const navigate = useNavigate();
  const [repairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => { fetchActiveRepairs(); }, []);

  const fetchActiveRepairs = async () => {
    try {
      const res = await api.get('/repair-workflow/active');
      setRepairs(res.data);
    } catch (error) { console.error('Error fetching active repairs:', error); }
    finally { setLoading(false); }
  };

  const handleMarkCompleted = async (repairId) => {
    if (!repairId || typeof repairId !== 'string') { alert('Invalid repair ID'); return; }
    if (!/^[0-9a-fA-F]{24}$/.test(repairId)) { alert('Invalid repair ID format'); return; }
    if (!window.confirm('Mark this repair as completed? The customer will be notified to make payment.')) return;
    try { await api.post('/repair-workflow/mark-completed', { repairId }); alert('✅ Repair marked as completed!'); fetchActiveRepairs(); }
    catch (error) { alert(error.response?.data?.message || 'Error updating repair status'); }
  };

  const handleStatusUpdate = async (repairId, currentStatus) => {
    if (!repairId || typeof repairId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(repairId)) { alert('Invalid repair ID'); return; }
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
    try { await api.post(`/repair-workflow/${repairId}/update-status`, { status: nextStatus }); alert('✅ Status updated!'); fetchActiveRepairs(); }
    catch (error) { alert('Error updating status'); }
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
    const si = getStatusInfo(repair.status);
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
    if (['price_proposed', 'completed_by_technician'].includes(repair.status)) {
      return (<div className="ta-status-info"><span style={{ color: si.color }}>{si.icon}</span><span>{si.text}</span></div>);
    }
    if (repair.status === 'payment_completed') {
      return (<div className="ta-status-info success"><FiCheckCircle /><span>Payment Received</span></div>);
    }
    return null;
  };

  const filteredRepairs = repairs.filter(r => filter === 'all' || r.status === filter);
  const stats = {
    total: repairs.length,
    waiting: repairs.filter(r => r.status === 'price_proposed').length,
    ready: repairs.filter(r => r.status === 'approved_by_user').length,
    inProgress: repairs.filter(r => r.status === 'in_progress').length,
    diagnosed: repairs.filter(r => r.status === 'diagnosed').length,
    repairing: repairs.filter(r => r.status === 'repairing').length,
    awaiting: repairs.filter(r => r.status === 'completed_by_technician').length,
    completed: repairs.filter(r => r.status === 'payment_completed').length
  };

  const STAT_CARDS = [
    { key: "total", label: "Total Active", value: stats.total, color: "#6366f1", icon: <FiActivity /> },
    { key: "waiting", label: "Waiting Approval", value: stats.waiting, color: "#f59e0b", icon: <FiClock /> },
    { key: "ready", label: "Ready to Start", value: stats.ready, color: "#3b82f6", icon: <FiPlay /> },
    { key: "progress", label: "In Progress", value: stats.inProgress, color: "#8b5cf6", icon: <FiTool /> },
    { key: "diagnosed", label: "Diagnosed", value: stats.diagnosed, color: "#06b6d4", icon: <FiSearch /> },
    { key: "repairing", label: "Repairing", value: stats.repairing, color: "#f97316", icon: <FiTool /> },
    { key: "awaiting", label: "Awaiting Payment", value: stats.awaiting, color: "#f97316", icon: <FiClock /> },
    { key: "completed", label: "Completed", value: stats.completed, color: "#10b981", icon: <FiCheckCircle /> },
  ];

  const FILTER_TABS = [
    { key: 'all', label: 'All', count: repairs.length },
    { key: 'price_proposed', label: 'Waiting', count: stats.waiting },
    { key: 'approved_by_user', label: 'Ready', count: stats.ready },
    { key: 'in_progress', label: 'In Progress', count: stats.inProgress },
    { key: 'diagnosed', label: 'Diagnosed', count: stats.diagnosed },
    { key: 'repairing', label: 'Repairing', count: stats.repairing },
    { key: 'completed_by_technician', label: 'Awaiting Pay', count: stats.awaiting },
  ];

  if (loading) return (
    <div className="ta-page"><div className="loading-container"><div className="spinner"></div><p>Loading active repairs...</p></div></div>
  );

  return (
    <div className="ta-page">
      <motion.div className="ta-header" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <motion.button className="ta-back-btn" onClick={() => navigate('/technician/dashboard')} whileHover={{ x: -3 }} whileTap={{ scale: 0.96 }}>
          <FiArrowLeft /> Back to Dashboard
        </motion.button>
        <div>
          <h1>Active Repairs</h1>
          <p className="ta-subtitle">Manage and track your ongoing repair work</p>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="ta-stats-grid">
        {STAT_CARDS.map((card, i) => (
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
          <button key={tab.key} className={`ta-filter-btn ${filter === tab.key ? 'active' : ''}`} onClick={() => setFilter(tab.key)}>
            {tab.label} <span className="ta-filter-count">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Cards */}
      {filteredRepairs.length === 0 ? (
        <div className="ta-empty"><div className="ta-empty-icon">📭</div><h3>No repairs found</h3><p>{filter === 'all' ? 'No active repairs at the moment' : `No repairs in this status`}</p></div>
      ) : (
        <motion.div className="ta-grid" variants={{ animate: { transition: { staggerChildren: 0.08 } } }} initial="initial" animate="animate">
          {filteredRepairs.map((repair) => {
            const si = getStatusInfo(repair.status);
            return (
              <motion.div key={repair._id} className="ta-card" variants={fadeUp} whileHover={{ y: -4 }}>
                <div className="ta-card-top">
                  <div>
                    <h3>{repair.laptopModel}</h3>
                    <span className="ta-repair-id">#{repair._id.substring(0, 8)}</span>
                  </div>
                  <span className="ta-status-badge" style={{ background: `${si.color}12`, color: si.color }}>
                    {si.icon} {si.text}
                  </span>
                </div>

                <div className="ta-card-body">
                  <div className="ta-info-grid">
                    <div className="ta-info-item"><FiUser className="ta-ii" /><div><span className="ta-il">Customer</span><span className="ta-iv">{repair.fullName}</span></div></div>
                    <div className="ta-info-item"><FiMail className="ta-ii" /><div><span className="ta-il">Email</span><span className="ta-iv">{repair.email}</span></div></div>
                    <div className="ta-info-item"><FiTool className="ta-ii" /><div><span className="ta-il">Service</span><span className="ta-iv">{repair.serviceType}</span></div></div>
                    <div className="ta-info-item"><FiCalendar className="ta-ii" /><div><span className="ta-il">Preferred Date</span><span className="ta-iv">{new Date(repair.preferredDate).toLocaleDateString()}</span></div></div>
                    <div className="ta-info-item"><FiDollarSign className="ta-ii" /><div><span className="ta-il">Repair Price</span><span className="ta-iv ta-price">₹{(repair.repairPrice || repair.estimatedPrice || 0).toLocaleString()}</span></div></div>
                    <div className="ta-info-item"><FiAlertCircle className="ta-ii" /><div><span className="ta-il">Issue</span><span className="ta-iv">{repair.issueDescription?.substring(0, 60)}{repair.issueDescription?.length > 60 ? '...' : ''}</span></div></div>
                  </div>
                </div>

                <div className="ta-card-footer">
                  {getActionButton(repair)}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default TechnicianActiveRepairs;
