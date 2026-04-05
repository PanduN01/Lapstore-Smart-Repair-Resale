import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiInbox, FiUser, FiPower, FiTrash2, FiCheck, FiX, FiClock, FiSend, FiMail, FiRefreshCw } from 'react-icons/fi';
import api from '../config/api';
import './AdminInbox.css';

const AdminInbox = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState(null); // request object or null
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(null); // request id being processed

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/admin/account-requests');
      setRequests(res.data);
    } catch (err) {
      console.error('Error fetching account requests:', err);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleApprove = async (requestId) => {
    if (!window.confirm('Are you sure you want to approve this request?')) return;
    setProcessing(requestId);
    try {
      const res = await api.put(`/users/admin/account-request/${requestId}/approve`);
      alert(res.data.message);
      fetchRequests();
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving request');
    } finally { setProcessing(null); }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { alert('Please provide a reason for rejection.'); return; }
    setProcessing(rejectModal._id);
    try {
      const res = await api.put(`/users/admin/account-request/${rejectModal._id}/reject`, {
        adminReason: rejectReason.trim()
      });
      alert(res.data.message);
      setRejectModal(null);
      setRejectReason('');
      fetchRequests();
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting request');
    } finally { setProcessing(null); }
  };

  const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

  if (loading) {
    return (
      <div className="admin-inbox-page">
        <div className="admin-inbox-loading">
          <div className="spinner"></div>
          <p>Loading account requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-inbox-page">
      <div className="admin-inbox-header">
        <div className="admin-inbox-header-left">
          <FiInbox className="admin-inbox-icon" />
          <div>
            <h2>Inbox</h2>
            <p className="admin-inbox-subtitle">{requests.length} pending account request{requests.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
      </div>

      {requests.length === 0 ? (
        <motion.div className="admin-inbox-empty" {...fadeUp}>
          <div className="admin-inbox-empty-icon">📭</div>
          <h3>No Pending Requests</h3>
          <p>All account requests have been processed. New requests from technicians will appear here.</p>
        </motion.div>
      ) : (
        <div className="admin-inbox-list">
          {requests.map((req, i) => (
            <motion.div key={req._id} className="admin-inbox-card"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <div className="admin-inbox-card-accent" data-type={req.type}></div>
              
              <div className="admin-inbox-card-header">
                <div className="admin-inbox-type-badge" data-type={req.type}>
                  {req.type === 'deactivate' ? <FiPower /> : req.type === 'reactivate' ? <FiRefreshCw /> : <FiTrash2 />}
                  <span>{req.type === 'deactivate' ? 'Deactivation Request' : req.type === 'reactivate' ? 'Reactivation Request' : 'Deletion Request'}</span>
                </div>
                <div className="admin-inbox-time">
                  <FiClock />
                  <span>{new Date(req.createdAt).toLocaleDateString()} {new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              <div className="admin-inbox-tech-info">
                <div className="admin-inbox-avatar">
                  <FiUser />
                </div>
                <div className="admin-inbox-tech-details">
                  <span className="admin-inbox-tech-name">{req.technicianId?.name || 'Unknown'}</span>
                  <span className="admin-inbox-tech-email">{req.technicianId?.email || 'N/A'}</span>
                  {req.technicianId?.phone && <span className="admin-inbox-tech-phone"><FiMail /> {req.technicianId.phone}</span>}
                </div>
              </div>

              <div className="admin-inbox-reason">
                <span className="admin-inbox-reason-label">Reason:</span>
                <p>{req.reason}</p>
              </div>

              <div className="admin-inbox-actions">
                <motion.button
                  className="admin-inbox-approve-btn"
                  onClick={() => handleApprove(req._id)}
                  disabled={processing === req._id}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  {processing === req._id ? 'Processing...' : <><FiCheck /> Approve</>}
                </motion.button>
                <motion.button
                  className="admin-inbox-reject-btn"
                  onClick={() => { setRejectModal(req); setRejectReason(''); }}
                  disabled={processing === req._id}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  <FiX /> Reject
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* ═══ REJECT REASON MODAL ═══ */}
      <AnimatePresence>
        {rejectModal && (
          <motion.div className="admin-reject-overlay" onClick={() => { setRejectModal(null); setRejectReason(''); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div className="admin-reject-modal" onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <button className="admin-reject-close" onClick={() => { setRejectModal(null); setRejectReason(''); }}><FiX /></button>
              <div className="admin-reject-header">
                <div className="admin-reject-icon"><FiX /></div>
                <h3>Reject {rejectModal.type === 'deactivate' ? 'Deactivation' : 'Deletion'} Request</h3>
                <p>Rejecting request from <strong>{rejectModal.technicianId?.name}</strong></p>
              </div>
              <div className="admin-reject-form">
                <label>Reason for rejection</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Please provide a reason for rejecting this request..."
                  rows="4"
                />
              </div>
              <div className="admin-reject-actions">
                <motion.button
                  className="admin-reject-send-btn"
                  onClick={handleReject}
                  disabled={processing || !rejectReason.trim()}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  {processing ? 'Sending...' : <><FiSend /> Send Rejection</>}
                </motion.button>
                <motion.button className="admin-reject-cancel-btn" onClick={() => { setRejectModal(null); setRejectReason(''); }}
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

export default AdminInbox;
