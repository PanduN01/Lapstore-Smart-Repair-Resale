import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './Inbox.css';

const SellInbox = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [verificationNotifs, setVerificationNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDisagreeModal, setShowDisagreeModal] = useState(false);
  const [disagreeReason, setDisagreeReason] = useState('');
  const [disagreeNotif, setDisagreeNotif] = useState(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      // Fetch price proposals from sell requests
      const sellRes = await api.get('/sell-requests/my-requests');
      const actionable = sellRes.data.filter(r => r.status === 'price_proposed');
      setNotifications(actionable);

      // Fetch verification notifications from inbox
      const inboxRes = await api.get('/user/inbox');
      const verifNotifs = inboxRes.data.filter(n => n.type === 'verification_request');
      setVerificationNotifs(verifNotifs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (sellRequestId) => {
    if (!window.confirm('Accept this price offer? Your laptop will be listed on the marketplace.')) return;
    setActionLoading(true);
    try {
      await api.post(`/sell-requests/${sellRequestId}/accept-price`);
      alert('Price accepted! Your laptop will be listed on the marketplace soon.');
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Error accepting price');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = (sellRequest) => {
    setSelectedNotif(sellRequest);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const submitReject = async () => {
    if (!rejectionReason.trim()) { alert('Please provide a reason'); return; }
    setActionLoading(true);
    try {
      await api.post(`/sell-requests/${selectedNotif._id}/reject-price`, { rejectionReason });
      alert('Offer rejected.');
      setShowRejectModal(false);
      setSelectedNotif(null);
      setRejectionReason('');
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Error rejecting price');
    } finally {
      setActionLoading(false);
    }
  };

  /* ── Verification Agree/Disagree ── */
  const handleAgreeVerification = async (id) => {
    if (!window.confirm('Are you sure you agree to the physical verification? Admin will schedule a pickup date.')) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/user/inbox/${id}/agree-verification`);
      alert(res.data.message || 'Verification agreed! Admin will contact you with a pickup date.');
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Error agreeing to verification');
    } finally { setActionLoading(false); }
  };

  const handleDisagreeVerification = (notif) => {
    setDisagreeNotif(notif);
    setDisagreeReason('');
    setShowDisagreeModal(true);
  };

  const submitDisagreeVerification = async () => {
    if (!disagreeReason.trim()) { alert('Please provide a reason for disagreeing'); return; }
    setActionLoading(true);
    try {
      const res = await api.post(`/user/inbox/${disagreeNotif._id}/disagree-verification`, { reason: disagreeReason });
      alert(res.data.message || 'Verification declined. Admin has been notified.');
      setShowDisagreeModal(false);
      setDisagreeNotif(null);
      setDisagreeReason('');
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Error declining verification');
    } finally { setActionLoading(false); }
  };

  const hasItems = notifications.length > 0 || verificationNotifs.length > 0;

  if (loading) {
    return (
      <div className="inbox-page">
        <div className="inbox-mesh-bg"></div>
        <div className="inbox-loading">
          <div className="inbox-spinner"></div>
          <p>Loading sell requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="inbox-page">
      <div className="inbox-mesh-bg"></div>

      <button onClick={() => navigate('/dashboard')} className="back-button">← Back to Dashboard</button>

      <div className="inbox-header">
        <h1><span className="inbox-title-gradient sell">Sell Requests</span></h1>
        <p className="inbox-subtitle">Review price proposals and verification requests for your laptops</p>
      </div>

      {!hasItems ? (
        <div className="empty-state">
          <span className="empty-state-icon">📦</span>
          <p>No pending sell requests</p>
          <p className="empty-hint">All your sell requests are up to date. New price proposals will appear here.</p>
          <button onClick={() => navigate('/my-sell-requests')} className="empty-state-btn" style={{ background: 'linear-gradient(135deg, #f59e0b, #f97316)' }}>
            📋 View All Sell Requests
          </button>
        </div>
      ) : (
        <div className="notifications-list">
          {/* ── Verification Requests ── */}
          {verificationNotifs.map(notif => (
            <div key={notif._id} className="notification-card sell-notification">
              <div className="notification-header">
                <h3>🔍 Physical Verification Required</h3>
                <span className="notification-date">
                  {new Date(notif.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div className="notification-body">
                <p className="notification-message">{notif.message}</p>
                <div className="sell-details" style={{ borderLeft: '3px solid #f59e0b', paddingLeft: '12px', marginTop: '10px' }}>
                  <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
                    The admin needs to physically verify your laptop before it can be listed. If you agree, admin will provide a date to collect the laptop for verification.
                  </p>
                </div>
              </div>
              <div className="notification-actions">
                <button onClick={() => handleAgreeVerification(notif._id)} className="accept-btn" disabled={actionLoading}>
                  {actionLoading ? '⏳ Processing...' : '✔ Agree'}
                </button>
                <button onClick={() => handleDisagreeVerification(notif)} className="cancel-btn" disabled={actionLoading}>
                  ✖ Disagree
                </button>
              </div>
            </div>
          ))}

          {/* ── Price Proposals ── */}
          {notifications.map(req => (
            <div key={req._id} className="notification-card sell-notification">
              <div className="notification-header">
                <h3>💰 Price Evaluation Ready</h3>
                <span className="notification-date">
                  {new Date(req.priceProposedAt || req.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>

              <div className="notification-body">
                <p className="notification-message">
                  Your laptop has been evaluated by our team. Review the offer below and accept or reject.
                </p>
                <div className="sell-details">
                  <p><strong>Laptop</strong> {req.brand} {req.model}</p>
                  <p><strong>Condition</strong> {req.condition || 'N/A'}</p>
                  <p><strong>Your Expected Price</strong> ₹{req.expectedPrice?.toLocaleString()}</p>
                  <p className="estimated-price">
                    <strong>Our Offer</strong> <span className="price-highlight">₹{req.estimatedPrice?.toLocaleString()}</span>
                  </p>
                  {req.priceEstimation?.reasons?.length > 0 && (
                    <div className="price-reasons">
                      <strong>Evaluation Reasons</strong>
                      <ul>
                        {req.priceEstimation.reasons.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div className="notification-actions">
                <button onClick={() => handleAccept(req._id)} className="accept-btn" disabled={actionLoading}>
                  {actionLoading ? '⏳ Processing...' : '✔ Accept Offer'}
                </button>
                <button onClick={() => handleReject(req)} className="cancel-btn" disabled={actionLoading}>
                  ✖ Reject Offer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Price Modal */}
      {showRejectModal && selectedNotif && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Reject Price Offer</h3>
            <p>Please provide a reason for rejecting the ₹{selectedNotif.estimatedPrice?.toLocaleString()} offer for your {selectedNotif.brand} {selectedNotif.model}:</p>
            <textarea
              placeholder="Enter your reason for rejection..."
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              rows="4"
            />
            <div className="modal-actions">
              <button onClick={submitReject} disabled={actionLoading} className="modal-reject-btn">
                {actionLoading ? '⏳ Submitting...' : 'Confirm Rejection'}
              </button>
              <button onClick={() => setShowRejectModal(false)} className="modal-cancel-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disagree Verification Modal */}
      {showDisagreeModal && disagreeNotif && (
        <div className="modal-overlay" onClick={() => setShowDisagreeModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Decline Physical Verification</h3>
            <p>Please provide a reason for declining the physical verification:</p>
            <textarea
              placeholder="Enter your reason for declining..."
              value={disagreeReason}
              onChange={e => setDisagreeReason(e.target.value)}
              rows="4"
            />
            <div className="modal-actions">
              <button onClick={submitDisagreeVerification} disabled={actionLoading} className="modal-reject-btn">
                {actionLoading ? '⏳ Submitting...' : 'Submit'}
              </button>
              <button onClick={() => setShowDisagreeModal(false)} className="modal-cancel-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SellInbox;
