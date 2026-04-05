import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiArrowLeft, FiEye, FiX, FiSend, FiDollarSign, FiUser, FiMail, FiAlertCircle, FiCalendar, FiMonitor } from 'react-icons/fi';
import api, { API_URL } from '../config/api';
import './TechnicianPendingRequests.css';

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

const TechnicianPendingRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [estimatedPrice, setEstimatedPrice] = useState('');
  const [technicianMessage, setTechnicianMessage] = useState('');
  const [showModal, setShowModal] = useState(false);

  useEffect(() => { fetchPendingRequests(); }, []);

  const fetchPendingRequests = async () => {
    try {
      const res = await api.get('/repair-workflow/pending');
      setRequests(res.data);
    } catch (error) { console.error('Error fetching pending requests:', error); }
    finally { setLoading(false); }
  };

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
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'Server error';
      alert(`Error: ${errorMessage}`);
    }
  };

  const handleReject = async (requestId) => {
    if (!window.confirm('Are you sure you want to reject this request?')) return;
    try { await api.post(`/repair-workflow/${requestId}/reject`); alert('Request rejected'); fetchPendingRequests(); }
    catch (error) { alert('Error rejecting request'); }
  };

  if (loading) return (
    <div className="tp-page"><div className="loading-container"><div className="spinner"></div><p>Loading requests...</p></div></div>
  );

  return (
    <div className="tp-page">
      <motion.div className="tp-header" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <motion.button className="tp-back-btn" onClick={() => navigate('/technician/dashboard')}
          whileHover={{ x: -3 }} whileTap={{ scale: 0.96 }}
        >
          <FiArrowLeft /> Back to Dashboard
        </motion.button>
        <div>
          <h1>Assigned Repair Requests</h1>
          <p className="tp-subtitle">{requests.length} request{requests.length !== 1 ? 's' : ''} assigned to you</p>
        </div>
      </motion.div>

      {requests.length === 0 ? (
        <div className="tp-empty">
          <div className="tp-empty-icon">📭</div>
          <h3>No assigned requests</h3>
          <p>Repair requests assigned to you by admin will appear here</p>
        </div>
      ) : (
        <motion.div className="tp-grid" variants={{ animate: { transition: { staggerChildren: 0.08 } } }} initial="initial" animate="animate">
          {requests.map((request) => (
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
                <motion.button className="tp-btn-view" onClick={() => handleViewDetails(request)}
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                ><FiEye /> View & Propose</motion.button>
                <motion.button className="tp-btn-reject" onClick={() => handleReject(request._id)}
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                ><FiX /> Reject</motion.button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Modal */}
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
                      {selectedRequest.issueImages.map((img, idx) => (
                        <img key={idx} src={`${API_URL}/${img}`} alt={`Issue ${idx + 1}`} />
                      ))}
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
                  <motion.button className="tp-btn-approve" onClick={handleProposePrice} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <FiSend /> Approve & Propose Price
                  </motion.button>
                  <motion.button className="tp-btn-cancel" onClick={() => setShowModal(false)} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    Cancel
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TechnicianPendingRequests;
