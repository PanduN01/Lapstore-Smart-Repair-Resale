import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './Inbox.css';

const Inbox = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchInbox(); }, []);

  const fetchInbox = async () => {
    try {
      const res = await api.get('/user/inbox');
      // Only show repair-related notifications here — sell/verification go to /sell-inbox
      const SELL_TYPES = ['sell_price_proposed', 'sell_request_update', 'sell_listed', 'sell_request_rejected', 'verification_request'];
      const repairOnly = res.data.filter(n => !SELL_TYPES.includes(n.type));
      setNotifications(repairOnly);
    } catch (err) {
      console.error('Inbox fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = async (id) => {
    try {
      await api.post(`/user/inbox/${id}/dismiss`);
      fetchInbox();
    } catch (err) {
      console.error('Dismiss error:', err);
    }
  };

  const handleAcceptRepair = async (id) => {
    if (!window.confirm('Accept this repair and proceed with the service?')) return;
    try {
      await api.post(`/user/inbox/${id}/accept`);
      alert('Repair approved! Check My Bookings for details.');
      fetchInbox();
    } catch (err) {
      alert(err.response?.data?.message || 'Error approving repair');
    }
  };

  const handleCancelRepair = async (id) => {
    if (!window.confirm('Cancel this repair request?')) return;
    try {
      await api.post(`/user/inbox/${id}/cancel`);
      alert('Repair cancelled');
      fetchInbox();
    } catch (err) {
      alert(err.response?.data?.message || 'Error cancelling repair');
    }
  };

  const renderRepairNotification = (notification) => {
    const repairData = notification.repairRequestId || notification.repairId;
    const isPaymentType = notification.type === 'repair_completed' || notification.type === 'payment_required';
    const isUpdateType = notification.type === 'repair_update';
    const isPriceProposal = notification.type === 'price_proposed';

    const titleMap = {
      repair_completed: '✅ Repair Completed — Payment Required',
      price_proposed: '🔧 Repair Price Proposed',
      repair_accepted: '🔧 Repair Request Accepted',
      payment_required: '💳 Payment Required',
      repair_update: '🔄 Repair Status Update'
    };

    return (
      <div key={notification._id} className="notification-card">
        <div className="notification-header">
          <h3>{titleMap[notification.type] || '🔧 Repair Update'}</h3>
          <span className="notification-date">
            {new Date(notification.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>

        <div className="notification-body">
          <p className="notification-message">{notification.message}</p>
          {repairData && (
            <div className="repair-details">
              <p><strong>Laptop</strong> {repairData.laptopModel}</p>
              <p><strong>Service</strong> {repairData.serviceType}</p>
              {isPaymentType ? (
                <p className="estimated-price">
                  <strong>Amount Due</strong> <span className="price-highlight">₹{(repairData.repairPrice || notification.estimatedPrice || 0).toLocaleString()}</span>
                </p>
              ) : isPriceProposal ? (
                <>
                  <p className="estimated-price">
                    <strong>Estimated Price</strong> <span className="price-highlight">₹{(notification.estimatedPrice || 0).toLocaleString()}</span>
                  </p>
                  {repairData.technicianMessage && (
                    <p className="tech-message">
                      <strong>Technician's Note:</strong> {repairData.technicianMessage}
                    </p>
                  )}
                </>
              ) : null}
            </div>
          )}
        </div>

        <div className="notification-actions">
          {isPaymentType ? (
            <button
              onClick={() => navigate(`/repair-payment/${notification.repairId?._id || notification.repairId}`)}
              className="payment-btn"
            >
              💳 Proceed to Payment
            </button>
          ) : isUpdateType ? (
            <button onClick={() => handleDismiss(notification._id)} className="cancel-btn" style={{ flex: 'none', padding: '12px 28px', background: 'rgba(107, 114, 128, 0.1)', color: '#9ca3af', border: '1px solid rgba(107, 114, 128, 0.2)' }}>
              ✓ Dismiss
            </button>
          ) : (
            <>
              <button onClick={() => handleAcceptRepair(notification._id)} className="accept-btn">
                ✔ Accept Repair
              </button>
              <button onClick={() => handleCancelRepair(notification._id)} className="cancel-btn">
                ✖ Cancel Repair
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="inbox-page">
        <div className="inbox-mesh-bg"></div>
        <div className="inbox-loading">
          <div className="inbox-spinner"></div>
          <p>Loading your inbox...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="inbox-page">
      <div className="inbox-mesh-bg"></div>

      <button onClick={() => navigate('/dashboard')} className="back-button">← Back to Dashboard</button>

      <div className="inbox-header">
        <h1><span className="inbox-title-gradient">Repair Notifications</span></h1>
        <p className="inbox-subtitle">Check updates on your repair bookings</p>
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">📭</span>
          <p>No repair notifications</p>
          <p className="empty-hint">You're all caught up! New repair updates will appear here.</p>
          <button onClick={() => navigate('/dashboard')} className="empty-state-btn">
            ← Go to Dashboard
          </button>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map(notification => renderRepairNotification(notification))}
        </div>
      )}
    </div>
  );
};

export default Inbox;
