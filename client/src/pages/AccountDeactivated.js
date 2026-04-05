import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiAlertTriangle, FiSend, FiX, FiArrowLeft, FiRefreshCw } from 'react-icons/fi';
import api from '../config/api';
import './AccountDeactivated.css';

const AccountDeactivated = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userEmail = location.state?.email || '';
  const userName = location.state?.name || '';
  
  const [showModal, setShowModal] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitReactivation = async () => {
    if (!reason.trim()) { alert('Please provide a reason for reactivation.'); return; }
    setSubmitting(true);
    try {
      // Need to login first to get a token for the API call
      // Since the account is deactivated, we'll use a special unauthenticated endpoint
      await api.post('/users/reactivation-request', {
        email: userEmail,
        reason: reason.trim()
      });
      setSubmitted(true);
      setShowModal(false);
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting request. Please try again.');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="deactivated-wrapper">
      <div className="deactivated-container">
        <motion.div className="deactivated-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="deactivated-icon">
            <FiAlertTriangle />
          </div>

          <h1 className="deactivated-title">Account Deactivated</h1>

          <p className="deactivated-message">
            <strong>Your account has been deactivated by the admin.</strong>
          </p>
          <p className="deactivated-desc">
            You are currently unable to access your technician dashboard or receive repair requests. 
            If you would like to reactivate your account, please submit a reactivation request below.
          </p>

          {submitted ? (
            <motion.div className="deactivated-success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="deactivated-success-icon">✅</div>
              <h3>Request Submitted!</h3>
              <p>Your reactivation request has been sent to the admin. You will receive an email once the admin reviews your request.</p>
              <button className="deactivated-back-btn" onClick={() => navigate('/login')}>
                <FiArrowLeft /> Go Back to Login
              </button>
            </motion.div>
          ) : (
            <div className="deactivated-actions">
              <motion.button
                className="deactivated-reactivate-btn"
                onClick={() => setShowModal(true)}
                whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(99,102,241,0.35)' }}
                whileTap={{ scale: 0.98 }}
              >
                <FiRefreshCw /> Click here to submit a reactivation request
              </motion.button>

              <button className="deactivated-back-btn" onClick={() => navigate('/login')}>
                <FiArrowLeft /> Back to Login
              </button>
            </div>
          )}
        </motion.div>
      </div>

      {/* ═══ REACTIVATION REQUEST MODAL ═══ */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="deactivated-modal-overlay" onClick={() => setShowModal(false)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div className="deactivated-modal" onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <button className="deactivated-modal-close" onClick={() => setShowModal(false)}><FiX /></button>
              
              <div className="deactivated-modal-icon"><FiRefreshCw /></div>
              <h2>Request Account Reactivation</h2>
              <p className="deactivated-modal-desc">
                Please explain why you'd like to reactivate your account. The admin will review your request.
              </p>
              
              <div className="deactivated-form-group">
                <label>Reason for reactivation</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="I would like to reactivate my account because..."
                  rows="4"
                />
              </div>
              
              <div className="deactivated-modal-actions">
                <motion.button
                  className="deactivated-submit-btn"
                  onClick={handleSubmitReactivation}
                  disabled={submitting || !reason.trim()}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  {submitting ? 'Submitting...' : <><FiSend /> Submit Request</>}
                </motion.button>
                <motion.button className="deactivated-cancel-btn" onClick={() => setShowModal(false)}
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

export default AccountDeactivated;
