import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import RepairTracker from '../components/RepairTracker';
import './MyRepairBookings.css';

const UserBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/repair-workflow/user/bookings');
      setBookings(res.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (bookingId, amount) => {
    // Validate bookingId to prevent SSRF (though api instance has fixed base URL)
    if (!bookingId || typeof bookingId !== 'string') {
      console.error('Invalid booking ID');
      alert('Invalid booking ID');
      return;
    }
    
    // Validate MongoDB ObjectId format (24 hex characters)
    if (!/^[0-9a-fA-F]{24}$/.test(bookingId)) {
      console.error('Invalid booking ID format');
      alert('Invalid booking ID format');
      return;
    }
    
    // Validate amount
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      console.error('Invalid payment amount');
      alert('Invalid payment amount');
      return;
    }
    
    if (!window.confirm(`Proceed with payment of ₹${amount}?`)) return;

    try {
      // Safe: api instance has fixed base URL, bookingId is validated
      await api.post(`/repair-workflow/user/payment/${bookingId}`, { 
        paymentId: 'MOCK_' + Date.now(), 
        paymentMethod: 'UPI' 
      });
      alert('Payment successful!');
      fetchBookings();
    } catch (error) {
      alert('Payment failed');
      console.error(error);
    }
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      'approved_by_user': 'badge-info',
      'in_progress': 'badge-warning',
      'repair_completed': 'badge-success',
      'awaiting_payment': 'badge-danger',
      'paid': 'badge-success',
      'closed': 'badge-secondary'
    };
    return statusColors[status] || 'badge-secondary';
  };

  const getStatusText = (status) => {
    const statusTexts = {
      'approved_by_user': 'Approved',
      'in_progress': 'In Progress',
      'repair_completed': 'Completed',
      'awaiting_payment': 'Payment Required',
      'paid': 'Paid',
      'closed': 'Closed'
    };
    return statusTexts[status] || status;
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="user-bookings-page">
      <button onClick={() => navigate('/dashboard')} className="back-button">
        ← Back to Dashboard
      </button>
      <h1>My Repair Bookings</h1>

      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>No bookings found</p>
        </div>
      ) : (
        <div className="bookings-grid">
          {bookings.map((booking) => (
            <div key={booking._id} className="booking-card">
              <div className="booking-header">
                <h3>{booking.laptopModel}</h3>
                <span className={`status-badge ${getStatusBadge(booking.status)}`}>
                  {getStatusText(booking.status)}
                </span>
              </div>
              
              <RepairTracker status={booking.status} />
              
              <div className="booking-body">
                <p><strong>Service:</strong> {booking.serviceType}</p>
                <p><strong>Booking ID:</strong> {booking._id.substring(0, 12)}</p>
                <p><strong>Repair Price:</strong> ₹{booking.repairPrice?.toLocaleString() || booking.estimatedPrice?.toLocaleString()}</p>
                <p><strong>Preferred Date:</strong> {new Date(booking.preferredDate).toLocaleDateString()}</p>
                {booking.technicianMessage && (
                  <p><strong>Technician Note:</strong> {booking.technicianMessage}</p>
                )}
              </div>
              {booking.status === 'awaiting_payment' && (
                <div className="booking-actions">
                  <button 
                    onClick={() => handlePayment(booking._id, booking.repairPrice)} 
                    className="pay-btn"
                  >
                    Pay Now - ₹{booking.repairPrice?.toLocaleString()}
                  </button>
                </div>
              )}
              {booking.status === 'paid' && (
                <div className="payment-success">
                  ✓ Payment Completed
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserBookings;
