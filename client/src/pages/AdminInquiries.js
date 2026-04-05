import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiSearch, FiMessageSquare, FiEye } from 'react-icons/fi';
import api from '../config/api';
import './AdminInquiries.css';

const AdminInquiries = () => {
  const navigate = useNavigate();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchInquiries(); }, []);

  const fetchInquiries = async () => {
    try {
      const res = await api.get('/marketplace/admin/inquiries');
      setInquiries(res.data);
    } catch (err) {
      console.error('Error fetching inquiries:', err);
    } finally { setLoading(false); }
  };

  const filtered = inquiries.filter(inq => {
    if (filter !== 'all' && inq.status !== filter) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      const match =
        inq.buyer?.name?.toLowerCase().includes(s) ||
        inq.seller?.name?.toLowerCase().includes(s) ||
        inq.laptop?.brand?.toLowerCase().includes(s) ||
        inq.laptop?.model?.toLowerCase().includes(s);
      if (!match) return false;
    }
    return true;
  });

  const statusCounts = {
    all: inquiries.length,
    open: inquiries.filter(i => i.status === 'open').length,
    in_progress: inquiries.filter(i => i.status === 'in_progress').length,
    closed: inquiries.filter(i => i.status === 'closed').length,
  };

  const getLaptopImage = (laptop) => {
    const img = laptop?.images?.[0];
    if (!img) return null;
    return img.startsWith('http') ? img : `http://localhost:5000${img}`;
  };

  const getLastMessage = (inq) => {
    const msgs = inq.messages || [];
    if (msgs.length === 0) return 'No messages';
    const last = msgs[msgs.length - 1];
    const text = last.message || '';
    return text.startsWith('__OFFER__') ? '💰 Offer sent' : text.length > 60 ? text.slice(0, 60) + '...' : text;
  };

  const getLastMessageRole = (inq) => {
    const msgs = inq.messages || [];
    if (msgs.length === 0) return '';
    return msgs[msgs.length - 1].senderRole;
  };

  if (loading) {
    return (
      <div className="ainq-page">
        <div className="ainq-loading"><div className="ainq-spinner" /><p>Loading inquiries...</p></div>
      </div>
    );
  }

  return (
    <div className="ainq-page">
      {/* Header */}
      <div className="ainq-header">
        <div className="ainq-header-left">
          <FiMessageSquare className="ainq-header-icon" />
          <div>
            <h2>Inquiry Monitor</h2>
            <p className="ainq-subtitle">{inquiries.length} total conversation{inquiries.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="ainq-search-wrap">
          <FiSearch className="ainq-search-icon" />
          <input
            type="text"
            placeholder="Search by buyer, seller, or laptop..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ainq-search"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="ainq-stats">
        <div className="ainq-stat" data-color="blue">
          <span className="ainq-stat-value">{statusCounts.all}</span>
          <span className="ainq-stat-label">Total</span>
        </div>
        <div className="ainq-stat" data-color="yellow">
          <span className="ainq-stat-value">{statusCounts.open}</span>
          <span className="ainq-stat-label">Open</span>
        </div>
        <div className="ainq-stat" data-color="orange">
          <span className="ainq-stat-value">{statusCounts.in_progress}</span>
          <span className="ainq-stat-label">In Progress</span>
        </div>
        <div className="ainq-stat" data-color="gray">
          <span className="ainq-stat-value">{statusCounts.closed}</span>
          <span className="ainq-stat-label">Closed</span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="ainq-filters">
        {['all', 'open', 'in_progress', 'closed'].map(f => (
          <button
            key={f}
            className={`ainq-filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All' : f === 'in_progress' ? 'In Progress' : f.charAt(0).toUpperCase() + f.slice(1)}
            <span className="ainq-filter-count">{statusCounts[f]}</span>
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="ainq-empty">
          <div className="ainq-empty-icon">💬</div>
          <h3>No inquiries found</h3>
          <p>{search ? 'Try a different search term' : 'No conversations match the selected filter'}</p>
        </div>
      ) : (
        <div className="ainq-list">
          {filtered.map((inq, i) => (
            <motion.div
              key={inq._id}
              className="ainq-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => navigate(`/admin/inquiry/${inq._id}`)}
            >
              <div className="ainq-card-img">
                {getLaptopImage(inq.laptop) ? (
                  <img src={getLaptopImage(inq.laptop)} alt={inq.laptop?.model} />
                ) : <span>💻</span>}
              </div>

              <div className="ainq-card-body">
                <div className="ainq-card-top">
                  <span className="ainq-card-laptop">{inq.laptop?.brand} {inq.laptop?.model}</span>
                  <span className="ainq-card-price">₹{inq.laptop?.price?.toLocaleString()}</span>
                </div>
                <div className="ainq-card-parties">
                  <span className="ainq-party buyer">👤 {inq.buyer?.name || 'Unknown'}</span>
                  <span className="ainq-arrow">↔</span>
                  <span className="ainq-party seller">👤 {inq.seller?.name || 'Unknown'}</span>
                </div>
                <div className="ainq-card-bottom">
                  <span className="ainq-last-msg">
                    {getLastMessageRole(inq) === 'admin' && <span className="ainq-admin-badge-sm">🛡️</span>}
                    {getLastMessage(inq)}
                  </span>
                  <div className="ainq-card-meta">
                    <span className="ainq-msg-count">💬 {inq.messages?.length || 0}</span>
                    <span className={`ainq-status ainq-status-${inq.status}`}>
                      {inq.status?.replace('_', ' ')}
                    </span>
                    <span className="ainq-date">
                      {new Date(inq.lastMessageAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ainq-card-action">
                <FiEye />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminInquiries;
