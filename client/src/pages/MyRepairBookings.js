import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './MyRepairBookings.css';

const MyRepairBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const fetchMyBookings = async () => {
    try {
      console.log('🔍 Fetching my bookings...');
      const res = await api.get('/repair-workflow/user/bookings');
      console.log('📥 Bookings response:', res.data);
      
      // Show all bookings, not just filtered ones
      setBookings(res.data);
    } catch (error) {
      console.error('❌ Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!window.confirm('Approve this repair and proceed with the service?')) return;

    try {
      await api.post(`/repair-workflow/${id}/accept`);
      alert('Repair approved! The technician will proceed with the repair.');
      fetchMyBookings();
    } catch (error) {
      alert('Error approving repair');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this repair request?')) return;

    try {
      await api.post(`/repair-workflow/${id}/cancel`);
      alert('Repair cancelled');
      fetchMyBookings();
    } catch (error) {
      alert('Error cancelling repair');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { label: 'Pending', color: '#f59e0b' },
      price_proposed: { label: 'Price Proposed', color: '#3b82f6' },
      approved_by_user: { label: 'Approved', color: '#10b981' },
      technician_assigned: { label: 'Assigned', color: '#6366f1' },
      in_progress: { label: 'In Progress', color: '#8b5cf6' },
      repair_completed: { label: 'Repair Completed', color: '#059669' },
      completed_by_technician: { label: 'Completed - Payment Pending', color: '#f59e0b' },
      awaiting_payment: { label: 'Awaiting Payment', color: '#f59e0b' },
      payment_pending: { label: 'Payment Pending', color: '#f59e0b' },
      paid: { label: 'Paid', color: '#10b981' },
      payment_completed: { label: 'Payment Completed', color: '#10b981' },
      repair_closed: { label: 'Closed', color: '#6b7280' },
      closed: { label: 'Closed', color: '#6b7280' },
      cancelled: { label: 'Cancelled', color: '#ef4444' }
    };
    const config = statusConfig[status] || { label: status, color: '#6b7280' };
    return <span className="status-badge" style={{background: config.color}}>{config.label}</span>;
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="my-repair-bookings">
      <button onClick={() => navigate('/dashboard')} className="back-button">← Back to Dashboard</button>
      <h1>My Repair Bookings</h1>

      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>No repair bookings yet</p>
          <button onClick={() => navigate('/book-repair')} className="book-btn">Book a Repair</button>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map(booking => (
            <div key={booking._id} className="booking-card">
              <div className="booking-header">
                <h3>{booking.laptopModel}</h3>
                {getStatusBadge(booking.status)}
              </div>

              <div className="booking-details">
                <p><strong>Service:</strong> {booking.serviceType}</p>
                <p><strong>Issue:</strong> {booking.issueDescription}</p>
                <p><strong>Preferred Date:</strong> {new Date(booking.preferredDate).toLocaleDateString()}</p>
                <p><strong>Submitted:</strong> {new Date(booking.createdAt).toLocaleDateString()}</p>
              </div>

              {booking.status === 'price_proposed' && (
                <div className="price-proposed-info">
                  <p className="price-info">Estimated Price: ₹{booking.estimatedPrice.toLocaleString()}</p>
                  {booking.technicianMessage && (
                    <p className="tech-message"><strong>Technician's Note:</strong> {booking.technicianMessage}</p>
                  )}
                  <div className="action-buttons">
                    <button onClick={() => handleApprove(booking._id)} className="approve-btn">✔ Accept Repair</button>
                    <button onClick={() => handleCancel(booking._id)} className="cancel-btn">✖ Cancel</button>
                  </div>
                </div>
              )}

              {booking.status === 'approved_by_user' && (
                <div className="approved-info">
                  <p>✓ Repair approved. Technician will proceed with the service.</p>
                  <p className="price-info">Repair Price: ₹{booking.repairPrice.toLocaleString()}</p>
                </div>
              )}

              {booking.status === 'cancelled' && (
                <div className="cancelled-info">
                  <p>✕ This repair request has been cancelled.</p>
                </div>
              )}

              {(booking.status === 'repair_completed' || booking.status === 'completed_by_technician' || booking.status === 'awaiting_payment' || booking.status === 'payment_pending') && (
                <div className="completed-info">
                  <p>✓ Your laptop repair has been completed!</p>
                  <p className="price-info">Amount to Pay: ₹{booking.repairPrice?.toLocaleString() || booking.estimatedPrice?.toLocaleString() || 0}</p>
                  {booking.paymentStatus !== 'paid' && (
                    <button onClick={() => navigate(`/repair-payment/${booking._id}`)} className="pay-btn">
                      Pay Now
                    </button>
                  )}
                </div>
              )}

              {booking.status === 'payment_completed' && (
                <div className="completed-info">
                  <p>✓ Payment completed successfully!</p>
                  <p className="price-info">Paid: ₹{booking.repairPrice?.toLocaleString() || 0}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyRepairBookings;
