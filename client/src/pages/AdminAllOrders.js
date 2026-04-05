import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/api";
import "./AdminAllOrders.css";

const AdminAllOrders = () => {
  const [laptopOrders, setLaptopOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    
    if (!token || !userStr) {
      navigate("/login");
      return;
    }

    try {
      const userData = JSON.parse(userStr);
      if (userData.role !== "admin") {
        navigate("/dashboard");
        return;
      }
    } catch (err) {
      console.error("Auth check error:", err);
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    fetchLaptopOrders();
  }, []);

  const fetchLaptopOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get("/orders/all");
      setLaptopOrders(res.data);
    } catch (err) {
      console.error("Error fetching laptop orders:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (id, status) => {
    // Validate inputs to prevent SSRF (though api instance has fixed base URL)
    if (!id || typeof id !== 'string') {
      console.error('Invalid order ID');
      alert('Invalid order ID');
      return;
    }
    
    // Validate MongoDB ObjectId format (24 hex characters)
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      console.error('Invalid order ID format');
      alert('Invalid order ID format');
      return;
    }
    
    // Validate status is one of allowed values
    const allowedStatuses = ['Processing', 'Cancelled', 'Shipped', 'Delivered'];
    if (!allowedStatuses.includes(status)) {
      console.error('Invalid status value');
      alert('Invalid status value');
      return;
    }
    
    try {
      // Safe: api instance has fixed base URL, id is validated
      await api.put(`/orders/${id}/status`, { status });
      fetchLaptopOrders();
    } catch (err) {
      console.error("Error updating order status:", err);
      alert("Failed to update order status");
    }
  };

  const handleBackToDashboard = () => {
    navigate("/admin/dashboard");
  };

  return (
    <div className="admin-orders-wrapper">
      <aside className="sidebar">
        <h2 className="logo">Admin Panel</h2>
        <nav>
          <ul>
            <li className="active">
              Laptop Orders
            </li>
          </ul>
        </nav>
        <div className="sidebar-footer">
          <button className="back-dashboard-btn" onClick={handleBackToDashboard}>
            ← Back to Dashboard
          </button>
        </div>
      </aside>

      <div className="admin-orders-main">
        <header className="dashboard-header">
          <h3>Laptop Purchase Orders</h3>
          <span className="back-link" onClick={handleBackToDashboard}>Back to Admin Dashboard</span>
        </header>

        <div className="orders-card">
          <h2>Laptop Purchase Orders</h2>

          {loading ? (
            <p className="no-orders">Loading...</p>
          ) : laptopOrders.length === 0 ? (
            <p className="no-orders">No laptop orders yet</p>
          ) : (
            <div className="orders-table-wrapper">
              <div className="orders-table header">
                <div>Order ID</div>
                <div>Customer Name</div>
                <div>Email</div>
                <div>Items</div>
                <div>Total Amount</div>
                <div>Status</div>
                <div>Date</div>
                <div>Actions</div>
              </div>

              {laptopOrders.map((order) => (
                <div className="orders-table-row" key={order._id}>
                  <div>{order._id.substring(0, 8)}</div>
                  <div>{order.customerName}</div>
                  <div>{order.customerEmail}</div>
                  <div>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="order-item-detail">
                        {item.quantity}x {item.model} - ₹{item.price * item.quantity}
                      </div>
                    ))}
                  </div>
                  <div>₹{order.totalAmount.toLocaleString()}</div>
                  <div>
                    <span className={`status-badge status-${order.status.toLowerCase()}`}>
                      {order.status}
                    </span>
                  </div>
                  <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                  <div className="action-buttons">
                    {order.status === "Pending" && (
                      <>
                        <button 
                          className="approve-btn"
                          onClick={() => handleUpdateOrderStatus(order._id, "Processing")}
                        >
                          Process
                        </button>
                        <button 
                          className="decline-btn"
                          onClick={() => handleUpdateOrderStatus(order._id, "Cancelled")}
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {order.status === "Processing" && (
                      <button 
                        className="approve-btn"
                        onClick={() => handleUpdateOrderStatus(order._id, "Shipped")}
                      >
                        Ship
                      </button>
                    )}
                    {order.status === "Shipped" && (
                      <button 
                        className="approve-btn"
                        onClick={() => handleUpdateOrderStatus(order._id, "Delivered")}
                      >
                        Deliver
                      </button>
                    )}
                    {order.status === "Delivered" && (
                      <span className="completed-text">Delivered</span>
                    )}
                    {order.status === "Cancelled" && (
                      <span className="cancelled-text">Cancelled</span>
                    )}
                    <button 
                      className="view-details-btn"
                      onClick={() => {
                        alert(`Order Details:\n\nOrder ID: ${order._id}\n\nCustomer: ${order.customerName}\nEmail: ${order.customerEmail}\n\nItems:\n${order.items.map(item => `- ${item.model} (${item.brand}): ₹${item.price} x ${item.quantity} = ₹${item.price * item.quantity}`).join('\n')}\n\nTotal: ₹${order.totalAmount}\nStatus: ${order.status}\n\nDelivery Address:\n${order.address?.fullName}\n${order.address?.addressLine1}\n${order.address?.addressLine2 || ''}\n${order.address?.city}, ${order.address?.state} - ${order.address?.pinCode}\nPhone: ${order.address?.phone}`);
                      }}
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="dashboard-footer">
          © 2026 Lapstore. All rights reserved.
        </footer>
      </div>
    </div>
  );
};

export default AdminAllOrders;
