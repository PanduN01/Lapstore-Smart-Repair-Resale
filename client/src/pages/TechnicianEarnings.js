import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiTrendingUp, FiClock, FiCheckCircle, FiDollarSign } from 'react-icons/fi';
import api from '../config/api';
import './TechnicianEarnings.css';

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

const TechnicianEarnings = () => {
  const navigate = useNavigate();
  const [repairs, setRepairs] = useState([]);
  const [stats, setStats] = useState({ totalEarnings: 0, pendingPayouts: 0, completedRepairs: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchEarnings(); }, []);

  const fetchEarnings = async () => {
    try {
      const res = await api.get('/repair/technician/earnings');
      setRepairs(res.data.repairs);
      setStats(res.data.stats);
    } catch (error) { console.error('Error fetching earnings:', error); }
    finally { setLoading(false); }
  };

  const STAT_CARDS = [
    { label: "Total Earnings", value: `₹${stats.totalEarnings.toLocaleString()}`, icon: <FiTrendingUp />, color: "#10b981" },
    { label: "Pending Payouts", value: `₹${stats.pendingPayouts.toLocaleString()}`, icon: <FiClock />, color: "#f59e0b" },
    { label: "Completed Repairs", value: stats.completedRepairs, icon: <FiCheckCircle />, color: "#6366f1" },
  ];

  if (loading) return (
    <div className="te-page"><div className="loading-container"><div className="spinner"></div><p>Loading earnings...</p></div></div>
  );

  return (
    <div className="te-page">
      <motion.div className="te-header" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <motion.button className="te-back-btn" onClick={() => navigate('/technician/dashboard')} whileHover={{ x: -3 }} whileTap={{ scale: 0.96 }}>
          <FiArrowLeft /> Back to Dashboard
        </motion.button>
        <div>
          <h1>My Earnings</h1>
          <p className="te-subtitle">Track your repair earnings and payout status</p>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="te-stats-grid">
        {STAT_CARDS.map((card, i) => (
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
      {repairs.length === 0 ? (
        <div className="te-empty">
          <div className="te-empty-icon">💰</div>
          <h3>No earnings yet</h3>
          <p>Complete repairs to start earning</p>
        </div>
      ) : (
        <motion.div className="te-table-section" {...fadeUp}>
          <h3 className="te-section-title"><FiDollarSign /> Earnings History</h3>
          <div className="te-data-table">
            <div className="te-table-header">
              <div>Repair ID</div><div>Customer</div><div>Laptop</div><div>Repair Price</div><div>My Earnings (80%)</div><div>Payout</div><div>Date</div>
            </div>
            {repairs.map((repair, i) => (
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
        </motion.div>
      )}
    </div>
  );
};

export default TechnicianEarnings;
