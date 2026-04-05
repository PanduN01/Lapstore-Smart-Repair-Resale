import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './AdminAllOrders.css';

const AdminPurchases = () => {
  const navigate = useNavigate();
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPurchase, setSelectedPurchase] = useState(null);

  useEffect(() => {
    fetchPurchases();
  }, []);

  const fetchPurchases = async () => {
    try {
      const res = await api.get('/orders/all');
      setPurchases(res.data);
    } catch (error) {
      console.error('Error fetching purchases:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="admin-loading">Loading...</div>;

  return (
    <div className="admin-orders-wrapper">
      <aside className="sidebar">
        <h2 className="logo">Admin Panel</h2>
        <nav>
          <ul>
            <li onClick={() => navigate('/admin/dashboard')}>Dashboard</li>
            <li className="active">Purchases</li>
          </ul>
        </nav>
      </aside>

      <div className="admin-orders-main">
        <header className="dashboard-header">
          <h3>Laptop Purchases</h3>
        </header>

        <div className="orders-card">
          <h2>All Purchases ({purchases.length})</h2>
          
          {purchases.length === 0 ? (
            <p className="no-orders">No purchases yet.</p>
          ) : (
            <div className="orders-table-wrapper">
              <div className="orders-table header">
                <div>Order ID</div>
                <div>Customer</div>
                <div>Items</div>
                <div>Total</div>
                <div>Payment</div>
                <div>Date</div>
                <div>Actions</div>
              </div>

              {purchases.map((purchase) => (
                <div className="orders-table-row" key={purchase._id}>
                  <div>#{purchase._id.slice(-6)}</div>
                  <div>{purchase.customerName}</div>
                  <div>{purchase.items.length} item(s)</div>
                  <div>₹{purchase.totalAmount.toLocaleString()}</div>
                  <div>
                    <span className={`status-badge ${purchase.paymentStatus || 'pending'}`}>
                      {purchase.paymentStatus || 'pending'}
                    </span>
                  </div>
                  <div>{new Date(purchase.createdAt).toLocaleDateString()}</div>
                  <div>
                    <button 
                      className="view-btn"
                      onClick={() => setSelectedPurchase(purchase)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedPurchase && (
          <div className="modal-overlay" onClick={() => setSelectedPurchase(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="close-btn" onClick={() => setSelectedPurchase(null)}>×</button>
              
              <h2>Purchase Details</h2>
              
              <div className="detail-section">
                <h3>Customer Information</h3>
                <p><strong>Name:</strong> {selectedPurchase.customerName}</p>
                <p><strong>Email:</strong> {selectedPurchase.customerEmail}</p>
                <p><strong>Phone:</strong> {selectedPurchase.contactPhone || 'N/A'}</p>
              </div>

              <div className="detail-section">
                <h3>Delivery Address</h3>
                <p>{selectedPurchase.address.addressLine1}</p>
                {selectedPurchase.address.addressLine2 && <p>{selectedPurchase.address.addressLine2}</p>}
                <p>{selectedPurchase.address.city}, {selectedPurchase.address.state}</p>
                <p>PIN: {selectedPurchase.address.pinCode}</p>
              </div>

              <div className="detail-section">
                <h3>Items Purchased</h3>
                {selectedPurchase.items.map((item, index) => (
                  <div key={index} className="item-detail">
                    <p><strong>{item.brand} {item.model}</strong></p>
                    <p>Quantity: {item.quantity} × ₹{item.price.toLocaleString()}</p>
                    <p>Subtotal: ₹{(item.quantity * item.price).toLocaleString()}</p>
                  </div>
                ))}
              </div>

              <div className="detail-section">
                <h3>Payment Details</h3>
                <p><strong>Total Amount:</strong> ₹{selectedPurchase.totalAmount.toLocaleString()}</p>
                <p><strong>Payment Status:</strong> {selectedPurchase.paymentStatus || 'pending'}</p>
                {selectedPurchase.paymentId && <p><strong>Payment ID:</strong> {selectedPurchase.paymentId}</p>}
                <p><strong>Order Date:</strong> {new Date(selectedPurchase.createdAt).toLocaleString()}</p>
              </div>
            </div>
          </div>
        )}

        <footer className="dashboard-footer">
          © 2026 Lapstore. All rights reserved.
        </footer>
      </div>
    </div>
  );
};

export default AdminPurchases;
