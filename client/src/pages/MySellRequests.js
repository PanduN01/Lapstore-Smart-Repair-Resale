import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiMonitor, FiArrowLeft, FiPlus, FiEye, FiX, FiClock, FiCheck, FiDollarSign, FiPackage, FiShoppingBag } from 'react-icons/fi';
import api from '../config/api';
import './MySellRequests.css';

const MySellRequests = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [dismissingIds, setDismissingIds] = useState(new Set());

  const fetchMyRequests = useCallback(async () => {
    try {
      const res = await api.get('/sell-requests/my-requests');
      setRequests(res.data);
    } catch (error) {
      if (error.response?.status === 401) navigate('/login');
    } finally { setLoading(false); }
  }, [navigate]);

  const handleAcceptPrice = useCallback(async (requestId) => {
    setActionLoading(true);
    try {
      await api.post(`/sell-requests/${requestId || selectedRequest?._id}/accept-price`);
      alert('Price accepted successfully! Your laptop will be listed on the marketplace soon.');
      fetchMyRequests();
      setShowModal(false);
    } catch (error) { alert(error.response?.data?.message || 'Error accepting price'); }
    finally { setActionLoading(false); }
  }, [fetchMyRequests, selectedRequest]);

  useEffect(() => { fetchMyRequests(); }, [fetchMyRequests]);

  useEffect(() => {
    const action = searchParams.get('action');
    const id = searchParams.get('id');
    if (action && id && requests.length > 0) {
      const request = requests.find(r => r._id === id);
      if (request) {
        setSelectedRequest(request); setShowModal(true);
        if (action === 'accept') { setTimeout(() => { if (window.confirm('Accept this price offer?')) handleAcceptPrice(id); }, 500); }
        else if (action === 'reject') { alert('Please provide a reason for rejecting this offer.'); }
      }
    }
  }, [searchParams, requests, handleAcceptPrice]);

  const statusConfig = {
    pending: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: 'Pending Review', icon: <FiClock /> },
    verification_requested: { color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', label: 'Verification Requested', icon: <FiEye /> },
    price_proposed: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', label: 'Price Proposed', icon: <FiDollarSign /> },
    price_accepted: { color: '#10b981', bg: 'rgba(16,185,129,0.1)', label: 'Price Accepted', icon: <FiCheck /> },
    rejected: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)', label: 'Rejected', icon: <FiX /> },
    listed_for_sale: { color: '#059669', bg: 'rgba(5,150,105,0.1)', label: 'Listed on Marketplace', icon: <FiPackage /> },
    sold: { color: '#1d4ed8', bg: 'rgba(29,78,216,0.1)', label: '🎉 Sold!', icon: <FiShoppingBag /> },
  };

  const getStatus = (s) => statusConfig[s] || { color: '#6b7280', bg: 'rgba(107,114,128,0.1)', label: s, icon: <FiClock /> };

  const handleRejectPrice = async () => {
    if (!rejectionReason.trim()) { alert('Please provide a reason for rejection'); return; }
    setActionLoading(true);
    try {
      await api.post(`/sell-requests/${selectedRequest._id}/reject-price`, { rejectionReason });
      alert('Price rejected. Your request has been closed.');
      fetchMyRequests(); setShowModal(false); setShowRejectInput(false);
    } catch (error) { alert(error.response?.data?.message || 'Error rejecting price'); }
    finally { setActionLoading(false); }
  };

  const handleDismiss = async (requestId) => {
    setDismissingIds(prev => new Set([...prev, requestId]));
    try {
      await api.post(`/sell-requests/${requestId}/dismiss`);
      // Animate out then remove
      setTimeout(() => {
        setRequests(prev => prev.filter(r => r._id !== requestId));
        setDismissingIds(prev => { const n = new Set(prev); n.delete(requestId); return n; });
      }, 500);
    } catch (error) {
      console.error('Dismiss error:', error);
      setDismissingIds(prev => { const n = new Set(prev); n.delete(requestId); return n; });
    }
  };

  const getImg = (req) => {
    if (req.images?.length > 0 && req.images[0]) {
      return req.images[0].startsWith('http') ? req.images[0] : `http://localhost:5000${req.images[0]}`;
    }
    return null;
  };

  // Filter out already dismissed items
  const activeRequests = requests.filter(r => !r.dismissed);
  // Separate final-state requests (sold/rejected) that haven't been dismissed yet
  const finalStateRequests = activeRequests.filter(r => r.status === 'sold' || r.status === 'rejected');
  const ongoingRequests = activeRequests.filter(r => r.status !== 'sold' && r.status !== 'rejected');

  return (
    <div className="msr-page">
      {/* NAV */}
      <nav className="msr-nav">
        <Link to="/" className="msr-nav-logo"><div className="msr-logo-icon"><FiMonitor /></div><span>Lap<span className="msr-accent">Store</span></span></Link>
        <motion.button className="msr-back-btn" onClick={() => navigate("/")} whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}>
          <FiArrowLeft /> Back to Home
        </motion.button>
      </nav>

      {/* HERO */}
      <section className="msr-hero">
        <div className="msr-hero-orb msr-orb-1" />
        <div className="msr-hero-orb msr-orb-2" />
        <motion.div className="msr-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <h1>My Sell <span className="msr-gradient-text">Requests</span></h1>
          <p>Track your laptop selling requests and manage price offers</p>
        </motion.div>
        <motion.button className="msr-new-btn" onClick={() => navigate('/sell-laptop')} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <FiPlus /> New Sell Request
        </motion.button>
      </section>

      {/* CONTENT */}
      <section className="msr-content">
        {loading ? (
          <div className="msr-loading"><div className="msr-loader"><div /><div /><div /></div><p>Loading your requests...</p></div>
        ) : activeRequests.length === 0 ? (
          <motion.div className="msr-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="msr-empty-icon">📦</div>
            <h3>No sell requests</h3>
            <p>Start by submitting your first laptop for sale</p>
            <motion.button onClick={() => navigate('/sell-laptop')} whileHover={{ scale: 1.05 }}>
              <FiPlus /> Submit First Request
            </motion.button>
          </motion.div>
        ) : (
          <>
            {/* Final state notifications (sold/rejected) — one-time dismissal banners */}
            {finalStateRequests.length > 0 && (
              <div className="msr-final-notices">
                <AnimatePresence>
                  {finalStateRequests.map(req => {
                    const isDismissing = dismissingIds.has(req._id);
                    const isSold = req.status === 'sold';
                    return (
                      <motion.div
                        key={req._id}
                        className={`msr-final-notice ${isSold ? 'msr-notice-sold' : 'msr-notice-rejected'}`}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: isDismissing ? 0 : 1, y: isDismissing ? -20 : 0 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        transition={{ duration: 0.4 }}
                      >
                        <div className="msr-notice-icon">{isSold ? '🎉' : '❌'}</div>
                        <div className="msr-notice-content">
                          <strong>{req.brand} {req.model}</strong>
                          {isSold ? (
                            <span>
                              Your laptop has been sold for ₹{req.estimatedPrice?.toLocaleString()}!
                              {req.soldAt && <> — Sold on {new Date(req.soldAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</>}
                              . Earnings credited to your wallet.
                            </span>
                          ) : (
                            <span>
                              This request was rejected.
                              {req.rejectionReason && <> Reason: {req.rejectionReason}</>}
                            </span>
                          )}
                        </div>
                        <button
                          className="msr-notice-dismiss"
                          onClick={() => handleDismiss(req._id)}
                          disabled={isDismissing}
                        >
                          {isDismissing ? '...' : 'Dismiss'}
                        </button>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}

            {/* Ongoing requests grid */}
            {ongoingRequests.length > 0 ? (
              <div className="msr-grid">
                {ongoingRequests.map((req, i) => {
                  const st = getStatus(req.status);
                  return (
                    <motion.div key={req._id} className="msr-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} whileHover={{ y: -6 }}>
                      <div className="msr-card-img">
                        {getImg(req) ? (
                          <img src={getImg(req)} alt={req.model} onError={(e) => { e.target.style.display = 'none'; }} />
                        ) : null}
                        <div className="msr-card-placeholder" style={{ display: getImg(req) ? 'none' : 'flex' }}>💻</div>
                        <span className="msr-card-status" style={{ background: st.bg, color: st.color, borderColor: `${st.color}30` }}>
                          {st.label}
                        </span>
                      </div>
                      <div className="msr-card-body">
                        <h3>{req.brand} {req.model}</h3>
                        <p className="msr-card-specs">{req.processor} • {req.ram} RAM • {req.storage}</p>
                        <div className="msr-card-row">
                          <span className="msr-card-price">₹{req.expectedPrice?.toLocaleString()}</span>
                          {req.estimatedPrice && <span className="msr-offered">Offered: ₹{req.estimatedPrice.toLocaleString()}</span>}
                        </div>
                        <div className="msr-card-meta">
                          <span>👁️ {req.views || 0} views</span>
                          <span>📅 {new Date(req.createdAt).toLocaleDateString()}</span>
                        </div>
                        <motion.button className="msr-view-btn" onClick={() => { setSelectedRequest(req); setShowModal(true); setRejectionReason(''); setShowRejectInput(false); }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                          <FiEye /> View Details
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : finalStateRequests.length > 0 ? (
              <motion.div className="msr-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: 20 }}>
                <div className="msr-empty-icon">✅</div>
                <h3>No active requests</h3>
                <p>All your requests have been completed. Dismiss the notifications above to clear them.</p>
                <motion.button onClick={() => navigate('/sell-laptop')} whileHover={{ scale: 1.05 }}>
                  <FiPlus /> Submit New Request
                </motion.button>
              </motion.div>
            ) : null}
          </>
        )}
      </section>

      {/* MODAL */}
      <AnimatePresence>
        {showModal && selectedRequest && (
          <motion.div className="msr-overlay" onClick={() => setShowModal(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="msr-modal" onClick={e => e.stopPropagation()} initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", damping: 25 }}>
              <button className="msr-modal-close" onClick={() => setShowModal(false)}><FiX /></button>

              {/* Header */}
              <div className="msr-modal-header">
                <div>
                  <h2>{selectedRequest.brand} {selectedRequest.model}</h2>
                  <p className="msr-modal-specs">{selectedRequest.processor} • {selectedRequest.ram} • {selectedRequest.storage}</p>
                </div>
                <span className="msr-modal-status" style={{ background: getStatus(selectedRequest.status).bg, color: getStatus(selectedRequest.status).color }}>
                  {getStatus(selectedRequest.status).label}
                </span>
              </div>

              {/* Details Grid */}
              <div className="msr-modal-details">
                {[
                  { label: 'Condition', value: selectedRequest.condition },
                  { label: 'Age', value: `${selectedRequest.age} years` },
                  { label: 'Expected Price', value: `₹${selectedRequest.expectedPrice?.toLocaleString()}` },
                  { label: 'Submitted', value: new Date(selectedRequest.createdAt).toLocaleDateString() },
                ].map((d, i) => (
                  <div key={i} className="msr-detail-item">
                    <span className="msr-detail-label">{d.label}</span>
                    <span className="msr-detail-value">{d.value}</span>
                  </div>
                ))}
              </div>

              {selectedRequest.description && (
                <div className="msr-modal-desc"><strong>Description:</strong> {selectedRequest.description}</div>
              )}

              {/* Images */}
              {selectedRequest.images?.length > 0 && (
                <div className="msr-modal-images">
                  {selectedRequest.images.map((img, i) => (
                    <img key={i} src={img.startsWith('http') ? img : `http://localhost:5000${img}`} alt={`Laptop ${i + 1}`} />
                  ))}
                </div>
              )}

              {/* Price Proposal */}
              {selectedRequest.status === 'price_proposed' && (
                <div className="msr-action-box">
                  <h4>🎯 Price Proposal — Action Required</h4>
                  <div className="msr-proposed-price">
                    <span>Offered Price:</span>
                    <span className="msr-price-amount">₹{selectedRequest.estimatedPrice?.toLocaleString()}</span>
                  </div>
                  {selectedRequest.priceEstimation?.reasons?.length > 0 && (
                    <ul className="msr-reasons">{selectedRequest.priceEstimation.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
                  )}
                  <div className="msr-action-btns">
                    <motion.button className="msr-accept-btn" onClick={() => handleAcceptPrice()} disabled={actionLoading} whileHover={{ scale: 1.03 }}>
                      {actionLoading ? 'Processing...' : '✅ Accept Offer'}
                    </motion.button>
                    <motion.button className="msr-reject-btn" onClick={() => setShowRejectInput(true)} disabled={actionLoading} whileHover={{ scale: 1.03 }}>
                      ❌ Reject Offer
                    </motion.button>
                  </div>
                  {showRejectInput && (
                    <motion.div className="msr-reject-input" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                      <textarea placeholder="Reason for rejecting..." value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} rows="3" />
                      <motion.button onClick={handleRejectPrice} disabled={actionLoading} whileHover={{ scale: 1.03 }}>
                        {actionLoading ? 'Submitting...' : 'Confirm Rejection'}
                      </motion.button>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Status Info */}
              {selectedRequest.status === 'price_accepted' && <div className="msr-info-box msr-info-success">✅ Price accepted. Your laptop will be listed on the marketplace soon!</div>}
              {selectedRequest.status === 'rejected' && <div className="msr-info-box msr-info-error">❌ This request has been rejected.{selectedRequest.rejectionReason && <><br /><strong>Reason:</strong> {selectedRequest.rejectionReason}</>}</div>}
              {selectedRequest.status === 'listed_for_sale' && <div className="msr-info-box msr-info-success">🎉 Your laptop is listed on the marketplace! Listed Price: ₹{selectedRequest.estimatedPrice?.toLocaleString()}</div>}
              {selectedRequest.status === 'sold' && <div className="msr-info-box msr-info-success">🎉 Your laptop has been sold! Sale Price: ₹{selectedRequest.estimatedPrice?.toLocaleString()}{selectedRequest.soldAt && <> — Sold on {new Date(selectedRequest.soldAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</>}<br />Your earnings have been credited to your wallet.</div>}
              {selectedRequest.status === 'verification_requested' && <div className="msr-info-box msr-info-blue">🔍 Admin has requested physical verification.{selectedRequest.adminMessage && <><br /><strong>Message:</strong> {selectedRequest.adminMessage}</>}</div>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MySellRequests;
