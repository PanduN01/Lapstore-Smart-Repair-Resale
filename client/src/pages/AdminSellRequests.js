import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './AdminSellRequests.css';

const AdminSellRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [verificationMessage, setVerificationMessage] = useState('');
  const [priceEstimate, setPriceEstimate] = useState({ amount: '', reasons: [''] });
  const [listingData, setListingData] = useState({ highlights: [''], featured: false });
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/admin/sell-requests');
      setRequests(res.data);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to fetch requests');
    }
  };

  const viewDetails = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
    // Reset forms
    setVerificationMessage('');
    setPriceEstimate({ amount: '', reasons: [''] });
    setListingData({ highlights: [''], featured: false });
    setRejectionReason('');
  };

  const requestVerification = async () => {
    if (!verificationMessage.trim()) {
      alert('Please enter a verification message');
      return;
    }
    
    setLoading(true);
    try {
      await api.post(`/admin/sell-request/${selectedRequest._id}/request-verification`, {
        adminMessage: verificationMessage
      });
      alert('Verification request sent successfully!');
      fetchRequests();
      setShowModal(false);
    } catch (error) {
      console.error('Error:', error);
      alert(error.response?.data?.message || 'Error requesting verification');
    } finally {
      setLoading(false);
    }
  };

  const proposePrice = async () => {
    const validReasons = priceEstimate.reasons.filter(r => r.trim() !== '');
    
    if (!priceEstimate.amount || validReasons.length === 0) {
      alert('Please enter price and at least one reason');
      return;
    }
    
    setLoading(true);
    try {
      await api.post(`/admin/sell-request/${selectedRequest._id}/propose-price`, {
        estimatedPrice: Number(priceEstimate.amount),
        priceReasons: validReasons
      });
      alert('Price proposal sent successfully!');
      fetchRequests();
      setShowModal(false);
    } catch (error) {
      console.error('Error:', error);
      alert(error.response?.data?.message || 'Error proposing price');
    } finally {
      setLoading(false);
    }
  };

  const listOnMarketplace = async () => {
    const validHighlights = listingData.highlights.filter(h => h.trim() !== '');
    
    setLoading(true);
    try {
      await api.post(`/admin/sell-request/${selectedRequest._id}/list-marketplace`, {
        highlights: validHighlights,
        featured: listingData.featured
      });
      alert('Laptop listed on marketplace successfully!');
      fetchRequests();
      setShowModal(false);
    } catch (error) {
      console.error('Error:', error);
      alert(error.response?.data?.message || 'Error listing on marketplace');
    } finally {
      setLoading(false);
    }
  };

  const rejectRequest = async () => {
    if (!rejectionReason.trim()) {
      alert('Please enter rejection reason');
      return;
    }
    
    setLoading(true);
    try {
      await api.patch(`/admin/sell-request/${selectedRequest._id}/status`, {
        status: 'rejected',
        rejectionReason: rejectionReason
      });
      alert('Request rejected');
      fetchRequests();
      setShowModal(false);
    } catch (error) {
      console.error('Error:', error);
      alert(error.response?.data?.message || 'Error rejecting request');
    } finally {
      setLoading(false);
    }
  };

  const reopenRequest = async () => {
    setLoading(true);
    try {
      await api.patch(`/admin/sell-request/${selectedRequest._id}/status`, {
        status: 'pending'
      });
      alert('Request reopened successfully');
      fetchRequests();
      setShowModal(false);
    } catch (error) {
      console.error('Error:', error);
      alert(error.response?.data?.message || 'Error reopening request');
    } finally {
      setLoading(false);
    }
  };

  const addReasonField = () => {
    setPriceEstimate({ ...priceEstimate, reasons: [...priceEstimate.reasons, ''] });
  };

  const updateReason = (index, value) => {
    const newReasons = [...priceEstimate.reasons];
    newReasons[index] = value;
    setPriceEstimate({ ...priceEstimate, reasons: newReasons });
  };

  const removeReason = (index) => {
    const newReasons = priceEstimate.reasons.filter((_, i) => i !== index);
    setPriceEstimate({ ...priceEstimate, reasons: newReasons });
  };

  const addHighlightField = () => {
    setListingData({ ...listingData, highlights: [...listingData.highlights, ''] });
  };

  const updateHighlight = (index, value) => {
    const newHighlights = [...listingData.highlights];
    newHighlights[index] = value;
    setListingData({ ...listingData, highlights: newHighlights });
  };

  const removeHighlight = (index) => {
    const newHighlights = listingData.highlights.filter((_, i) => i !== index);
    setListingData({ ...listingData, highlights: newHighlights });
  };

  const getStatusBadgeClass = (status) => {
    const statusMap = {
      'pending': 'status-pending',
      'verification_requested': 'status-verification',
      'price_proposed': 'status-proposed',
      'price_accepted': 'status-accepted',
      'rejected': 'status-rejected',
      'listed_for_sale': 'status-listed',
      'sold': 'status-sold'
    };
    return statusMap[status] || 'status-default';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'pending': 'Pending Review',
      'verification_requested': 'Verification Requested',
      'price_proposed': 'Price Proposed',
      'price_accepted': 'Price Accepted',
      'rejected': 'Rejected',
      'listed_for_sale': 'Listed on Marketplace',
      'sold': '🎉 Sold'
    };
    return labels[status] || status;
  };

  const canRequestVerification = (status) => {
    return status === 'pending';
  };

  const canProposePrice = (status) => {
    return status === 'verification_requested';
  };

  const canListOnMarketplace = (status) => {
    return status === 'price_accepted';
  };

  const canReject = (status) => {
    return status !== 'rejected' && status !== 'listed_for_sale' && status !== 'sold';
  };

  const canReopen = (status) => {
    return status === 'rejected';
  };

  const syncSoldStatus = async () => {
    try {
      const res = await api.post('/admin/sell-requests/sync-sold');
      alert(res.data.message);
      fetchRequests();
    } catch (error) {
      alert('Sync failed: ' + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="admin-sell-requests">
      <div className="page-header">
        <button onClick={() => navigate('/admin/dashboard')} className="back-button">
          ← Back to Dashboard
        </button>
        <h1>Sell Laptop Requests</h1>
        <p className="subtitle">Manage laptop selling requests and workflow</p>
        <button onClick={syncSoldStatus} className="back-button" style={{ marginTop: '8px', fontSize: '12px' }}>
          🔄 Sync Sold Status
        </button>
      </div>
      
      <div className="requests-container">
        {requests.length === 0 ? (
          <div className="empty-state">
            <p>No sell requests found</p>
          </div>
        ) : (
          <div className="requests-grid">
            {requests.map(req => (
              <div key={req._id} className="request-card">
                <div className="card-header">
                  <span className={`status-badge ${getStatusBadgeClass(req.status)}`}>
                    {getStatusLabel(req.status)}
                  </span>
                  {req.marketplaceListing?.featured && (
                    <span className="featured-badge">⭐ Featured</span>
                  )}
                </div>
                
                <div className="card-image">
                  {req.images && req.images.length > 0 ? (
                    <img 
                      src={req.images[0].startsWith('http') ? req.images[0] : `http://localhost:5000${req.images[0]}`}
                      alt={`${req.brand} ${req.model}`}
                      onError={(e) => e.target.src = 'https://via.placeholder.com/300x200?text=No+Image'}
                    />
                  ) : (
                    <div className="no-image">No Image</div>
                  )}
                </div>
                
                <div className="card-body">
                  <h3>{req.brand} {req.model}</h3>
                  <div className="card-details">
                    <div className="detail-row">
                      <span className="label">Seller:</span>
                      <span className="value">{req.user?.name}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Expected Price:</span>
                      <span className="value price">₹{req.expectedPrice?.toLocaleString()}</span>
                    </div>
                    {req.estimatedPrice && (
                      <div className="detail-row">
                        <span className="label">Estimated Price:</span>
                        <span className="value price">₹{req.estimatedPrice?.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="detail-row">
                      <span className="label">Condition:</span>
                      <span className="value">{req.condition}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Submitted:</span>
                      <span className="value">{new Date(req.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                
                <div className="card-footer">
                  <button onClick={() => viewDetails(req)} className="view-details-btn">
                    View Details & Manage
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            
            <div className="modal-header">
              <h2>{selectedRequest.brand} {selectedRequest.model}</h2>
              <span className={`status-badge ${getStatusBadgeClass(selectedRequest.status)}`}>
                {getStatusLabel(selectedRequest.status)}
              </span>
            </div>

            <div className="modal-body">
              {/* Laptop Details */}
              <div className="section">
                <h3>Laptop Specifications</h3>
                <div className="specs-grid">
                  <div className="spec-item">
                    <span className="spec-label">Processor:</span>
                    <span className="spec-value">{selectedRequest.processor}</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">RAM:</span>
                    <span className="spec-value">{selectedRequest.ram}</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Storage:</span>
                    <span className="spec-value">{selectedRequest.storage}</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Age:</span>
                    <span className="spec-value">{selectedRequest.age} years</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Condition:</span>
                    <span className="spec-value">{selectedRequest.condition}</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Expected Price:</span>
                    <span className="spec-value price">₹{selectedRequest.expectedPrice?.toLocaleString()}</span>
                  </div>
                </div>
                <div className="description">
                  <strong>Description:</strong>
                  <p>{selectedRequest.description}</p>
                </div>
              </div>

              {/* Seller Details */}
              <div className="section">
                <h3>Seller Information</h3>
                <div className="contact-grid">
                  <div className="contact-item">
                    <span className="contact-label">Name:</span>
                    <span className="contact-value">{selectedRequest.user?.name}</span>
                  </div>
                  <div className="contact-item">
                    <span className="contact-label">Email:</span>
                    <span className="contact-value">{selectedRequest.user?.email}</span>
                  </div>
                  <div className="contact-item">
                    <span className="contact-label">Phone:</span>
                    <span className="contact-value">{selectedRequest.phone}</span>
                  </div>
                  <div className="contact-item full-width">
                    <span className="contact-label">Address:</span>
                    <span className="contact-value">
                      {selectedRequest.address}, {selectedRequest.city}, {selectedRequest.state} - {selectedRequest.pincode}
                    </span>
                  </div>
                </div>
              </div>

              {/* Images */}
              <div className="section">
                <h3>Laptop Images</h3>
                <div className="images-grid">
                  {selectedRequest.images && selectedRequest.images.length > 0 ? (
                    selectedRequest.images.map((img, i) => (
                      <img 
                        key={i} 
                        src={img.startsWith('http') ? img : `http://localhost:5000${img}`}
                        alt={`Laptop ${i+1}`}
                        className="laptop-image"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    ))
                  ) : (
                    <p>No images available</p>
                  )}
                </div>
              </div>

              {/* Workflow Actions */}
              <div className="section workflow-section">
                <h3>Workflow Actions</h3>
                
                {/* Step 1: Request Verification */}
                {canRequestVerification(selectedRequest.status) && (
                  <div className="action-box">
                    <h4>Step 1: Request Physical Verification</h4>
                    <p className="help-text">Send a request to the seller for physical verification of the laptop</p>
                    <textarea
                      placeholder="Enter message for seller (e.g., Please bring your laptop to our office for physical verification)..."
                      value={verificationMessage}
                      onChange={(e) => setVerificationMessage(e.target.value)}
                      rows="3"
                    />
                    <button 
                      onClick={requestVerification} 
                      className="action-btn primary"
                      disabled={loading}
                    >
                      {loading ? 'Sending...' : 'Request Verification'}
                    </button>
                  </div>
                )}

                {/* Step 2: Propose Price */}
                {canProposePrice(selectedRequest.status) && (
                  <div className="action-box">
                    <h4>Step 2: Propose Price After Verification</h4>
                    <p className="help-text">Enter the estimated price and detailed reasons for the evaluation</p>
                    
                    <div className="form-group">
                      <label>Estimated Price (₹)</label>
                      <input
                        type="number"
                        placeholder="Enter estimated price"
                        value={priceEstimate.amount}
                        onChange={(e) => setPriceEstimate({ ...priceEstimate, amount: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Price Evaluation Reasons</label>
                      {priceEstimate.reasons.map((reason, index) => (
                        <div key={index} className="reason-input-group">
                          <input
                            type="text"
                            placeholder={`Reason ${index + 1} (e.g., Excellent processor performance)`}
                            value={reason}
                            onChange={(e) => updateReason(index, e.target.value)}
                          />
                          {priceEstimate.reasons.length > 1 && (
                            <button 
                              onClick={() => removeReason(index)} 
                              className="remove-btn"
                              type="button"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                      <button onClick={addReasonField} className="add-btn" type="button">
                        + Add Another Reason
                      </button>
                    </div>

                    <button 
                      onClick={proposePrice} 
                      className="action-btn primary"
                      disabled={loading}
                    >
                      {loading ? 'Sending...' : 'Send Price Proposal'}
                    </button>
                  </div>
                )}

                {/* Step 3: List on Marketplace */}
                {canListOnMarketplace(selectedRequest.status) && (
                  <div className="action-box">
                    <h4>Step 3: List on Marketplace</h4>
                    <p className="help-text">Add highlights and list the laptop on marketplace for buyers</p>
                    
                    <div className="form-group">
                      <label>Listing Highlights</label>
                      {listingData.highlights.map((highlight, index) => (
                        <div key={index} className="reason-input-group">
                          <input
                            type="text"
                            placeholder={`Highlight ${index + 1} (e.g., Admin verified, Excellent condition)`}
                            value={highlight}
                            onChange={(e) => updateHighlight(index, e.target.value)}
                          />
                          {listingData.highlights.length > 1 && (
                            <button 
                              onClick={() => removeHighlight(index)} 
                              className="remove-btn"
                              type="button"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                      <button onClick={addHighlightField} className="add-btn" type="button">
                        + Add Another Highlight
                      </button>
                    </div>

                    <div className="form-group">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={listingData.featured}
                          onChange={(e) => setListingData({ ...listingData, featured: e.target.checked })}
                        />
                        <span>Mark as Featured Listing</span>
                      </label>
                    </div>

                    <button 
                      onClick={listOnMarketplace} 
                      className="action-btn success"
                      disabled={loading}
                    >
                      {loading ? 'Listing...' : '🚀 List on Marketplace'}
                    </button>
                  </div>
                )}

                {/* Reject Option */}
                {canReject(selectedRequest.status) && (
                  <div className="action-box danger">
                    <h4>Reject Request</h4>
                    <p className="help-text">Reject this sell request with a reason</p>
                    <textarea
                      placeholder="Enter rejection reason..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows="2"
                    />
                    <button 
                      onClick={rejectRequest} 
                      className="action-btn danger"
                      disabled={loading}
                    >
                      {loading ? 'Rejecting...' : 'Reject Request'}
                    </button>
                  </div>
                )}

                {/* Reopen Rejected Request */}
                {canReopen(selectedRequest.status) && (
                  <div className="action-box">
                    <h4>Reopen Request</h4>
                    <p className="help-text">This request was rejected. You can reopen it to restart the workflow.</p>
                    {selectedRequest.rejectionReason && (
                      <div className="rejection-info">
                        <strong>Rejection Reason:</strong>
                        <p>{selectedRequest.rejectionReason}</p>
                      </div>
                    )}
                    <button 
                      onClick={reopenRequest} 
                      className="action-btn primary"
                      disabled={loading}
                    >
                      {loading ? 'Reopening...' : '🔄 Reopen Request'}
                    </button>
                  </div>
                )}

                {/* Status Info */}
                {(selectedRequest.status === 'price_proposed' || selectedRequest.status === 'listed_for_sale' || selectedRequest.status === 'sold') && (
                  <div className="info-box">
                    {selectedRequest.status === 'price_proposed' && (
                      <p>⏳ Waiting for user to accept/reject the price proposal</p>
                    )}
                    {selectedRequest.status === 'listed_for_sale' && (
                      <p>✅ This laptop is now listed on the marketplace!</p>
                    )}
                    {selectedRequest.status === 'sold' && (
                      <div>
                        <p>🎉 This laptop has been <strong>sold</strong> to a buyer!</p>
                        {selectedRequest.soldAt && (
                          <p>Sold on: {new Date(selectedRequest.soldAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        )}
                        <p>Seller earnings have been credited to their wallet automatically.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSellRequests;
