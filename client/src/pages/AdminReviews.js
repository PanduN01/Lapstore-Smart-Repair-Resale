import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiStar, FiCheck, FiX, FiTrash2, FiEye, FiEyeOff } from "react-icons/fi";
import api from "../config/api";

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/reviews/admin/all?status=${filter}`);
      setReviews(res.data || []);
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleApprove = async (id) => {
    if (!window.confirm("Approve this review? It will appear on the homepage.")) return;
    try {
      await api.put(`/reviews/admin/${id}/approve`);
      fetchReviews();
    } catch (err) {
      alert("Error approving review");
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt("Rejection reason (optional):");
    if (reason === null) return;
    try {
      await api.put(`/reviews/admin/${id}/reject`, { reason });
      fetchReviews();
    } catch (err) {
      alert("Error rejecting review");
    }
  };

  const handleToggleHomepage = async (id) => {
    try {
      await api.put(`/reviews/admin/${id}/toggle-homepage`);
      fetchReviews();
    } catch (err) {
      alert("Error toggling homepage visibility");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await api.delete(`/reviews/admin/${id}`);
      fetchReviews();
    } catch (err) {
      alert("Error deleting review");
    }
  };

  const getServiceLabel = (type) => {
    switch (type) {
      case 'repair': return '🔧 Repair';
      case 'purchase': return '💻 Purchase';
      case 'sell': return '💰 Sell';
      default: return '⭐ General';
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'approved': return { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981', label: '✅ Approved' };
      case 'rejected': return { bg: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', label: '❌ Rejected' };
      default: return { bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', label: '⏳ Pending' };
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>⭐ Customer Reviews</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['all', 'pending', 'approved', 'rejected'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '7px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
                border: 'none', cursor: 'pointer',
                background: filter === f ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'var(--bg-tertiary)',
                color: filter === f ? 'white' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <span style={{ fontSize: '48px', display: 'block', marginBottom: '12px' }}>📭</span>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>No {filter !== 'all' ? filter : ''} reviews found</p>
        </div>
      ) : (
        <AnimatePresence>
          {reviews.map(review => {
            const statusStyle = getStatusStyle(review.status);
            return (
              <motion.div
                key={review._id}
                {...fadeUp}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '20px 24px',
                  marginBottom: '16px',
                  transition: 'border-color 0.3s'
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '40px', height: '40px', borderRadius: '50%',
                      background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontWeight: 800, fontSize: '16px'
                    }}>
                      {review.userName?.charAt(0) || '?'}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontWeight: 700, fontSize: '15px' }}>{review.userName}</h4>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', opacity: 0.7 }}>
                        {review.userId?.email || ''} · {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      padding: '3px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
                      background: statusStyle.bg, color: statusStyle.color
                    }}>
                      {statusStyle.label}
                    </span>
                    <span style={{
                      padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
                      background: 'rgba(99, 102, 241, 0.1)', color: '#818cf8'
                    }}>
                      {getServiceLabel(review.serviceType)}
                    </span>
                  </div>
                </div>

                {/* Stars */}
                <div style={{ display: 'flex', gap: '3px', marginBottom: '8px' }}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <FiStar
                      key={i}
                      style={{
                        fontSize: '16px',
                        color: i < review.rating ? '#f59e0b' : 'var(--border-color)',
                        fill: i < review.rating ? '#f59e0b' : 'none'
                      }}
                    />
                  ))}
                </div>

                {/* Content */}
                {review.title && <h4 style={{ margin: '0 0 4px', fontWeight: 700, fontSize: '15px' }}>{review.title}</h4>}
                <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.65 }}>
                  "{review.text}"
                </p>

                {/* Homepage indicator */}
                {review.showOnHomepage && (
                  <div style={{
                    fontSize: '12px', color: '#10b981', marginBottom: '12px',
                    display: 'flex', alignItems: 'center', gap: '4px'
                  }}>
                    <FiEye /> Showing on homepage
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {review.status !== 'approved' && (
                    <button onClick={() => handleApprove(review._id)} style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      background: 'rgba(16, 185, 129, 0.1)', color: '#10b981',
                      border: '1px solid rgba(16, 185, 129, 0.2)', padding: '7px 14px',
                      borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                    }}>
                      <FiCheck /> Approve
                    </button>
                  )}
                  {review.status !== 'rejected' && (
                    <button onClick={() => handleReject(review._id)} style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444',
                      border: '1px solid rgba(239, 68, 68, 0.2)', padding: '7px 14px',
                      borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                    }}>
                      <FiX /> Reject
                    </button>
                  )}
                  {review.status === 'approved' && (
                    <button onClick={() => handleToggleHomepage(review._id)} style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      background: 'rgba(99, 102, 241, 0.1)', color: '#818cf8',
                      border: '1px solid rgba(99, 102, 241, 0.2)', padding: '7px 14px',
                      borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                    }}>
                      {review.showOnHomepage ? <><FiEyeOff /> Hide from Homepage</> : <><FiEye /> Show on Homepage</>}
                    </button>
                  )}
                  <button onClick={() => handleDelete(review._id)} style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-secondary)',
                    border: '1px solid var(--border-color)', padding: '7px 14px',
                    borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                  }}>
                    <FiTrash2 /> Delete
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      )}
    </div>
  );
};

export default AdminReviews;
