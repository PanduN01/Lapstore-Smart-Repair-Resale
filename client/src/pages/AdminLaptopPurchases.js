import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './AdminLaptopPurchases.css';

const AdminLaptopPurchases = () => {
  const navigate = useNavigate();
  const [purchases, setPurchases] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    paymentMethod: '',
    status: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchLaptopPurchases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const fetchLaptopPurchases = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.paymentMethod) params.append('paymentMethod', filters.paymentMethod);
      if (filters.status) params.append('status', filters.status);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      const res = await api.get(`/orders/all?${params}`);
      
      // Transform orders data to match expected format
      const transformedPurchases = res.data.map(order => ({
        orderId: order._id.substring(0, 8),
        customerName: order.customerName,
        email: order.customerEmail || order.contactEmail,
        items: order.items.map(item => ({
          laptopName: `${item.brand} ${item.model}`,
          quantity: item.quantity
        })),
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod || 'Cash on Delivery',
        orderStatus: order.status,
        purchaseDate: order.createdAt
      }));
      
      setPurchases(transformedPurchases);
      
      // Calculate stats
      const totalPurchases = transformedPurchases.length;
      const totalRevenue = transformedPurchases.reduce((sum, p) => sum + p.totalAmount, 0);
      const paymentMethods = transformedPurchases.map(p => p.paymentMethod);
      const mostUsedPaymentMethod = paymentMethods.length > 0 
        ? paymentMethods.sort((a,b) =>
            paymentMethods.filter(v => v===a).length - paymentMethods.filter(v => v===b).length
          ).pop()
        : 'N/A';
      
      setStats({
        totalPurchases,
        totalRevenue,
        mostUsedPaymentMethod
      });
    } catch (error) {
      console.error('Error fetching purchases:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const clearFilters = () => {
    setFilters({ paymentMethod: '', status: '', startDate: '', endDate: '' });
  };

  if (loading) return <div className="admin-loading">Loading...</div>;

  return (
    <div className="admin-purchases-wrapper">
      <aside className="sidebar">
        <h2 className="logo">Admin Panel</h2>
        <nav>
          <ul>
            <li onClick={() => navigate('/admin/dashboard')}>Dashboard</li>
            <li className="active">Laptop Purchases</li>
          </ul>
        </nav>
      </aside>

      <div className="admin-purchases-main">
        <header className="dashboard-header">
          <h3>Laptop Purchases</h3>
        </header>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <h4>Total Purchases</h4>
            <p className="stat-value">{stats.totalPurchases || 0}</p>
          </div>
          <div className="stat-card">
            <h4>Total Revenue</h4>
            <p className="stat-value">₹{(stats.totalRevenue || 0).toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h4>Most Used Payment</h4>
            <p className="stat-value">{stats.mostUsedPaymentMethod || 'N/A'}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <select name="paymentMethod" value={filters.paymentMethod} onChange={handleFilterChange}>
            <option value="">All Payment Methods</option>
            <option value="UPI">UPI</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Net Banking">Net Banking</option>
            <option value="Cash on Delivery">Cash on Delivery</option>
            <option value="Razorpay">Razorpay</option>
          </select>

          <select name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Processing">Processing</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} />
          <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} />
          
          <button onClick={clearFilters} className="clear-btn">Clear Filters</button>
        </div>

        {/* Purchases Table */}
        <div className="purchases-card">
          <h2>All Purchases ({purchases.length})</h2>
          
          {purchases.length === 0 ? (
            <p className="no-purchases">No purchases found.</p>
          ) : (
            <div className="purchases-table-wrapper">
              <table className="purchases-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer Name</th>
                    <th>Email</th>
                    <th>Laptop(s)</th>
                    <th>Total Amount</th>
                    <th>Payment Method</th>
                    <th>Status</th>
                    <th>Purchase Date</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.map((purchase, index) => (
                    <tr key={index}>
                      <td>#{purchase.orderId}</td>
                      <td>{purchase.customerName}</td>
                      <td>{purchase.email}</td>
                      <td>
                        {purchase.items.map((item, i) => (
                          <div key={i}>
                            {item.laptopName} (x{item.quantity})
                          </div>
                        ))}
                      </td>
                      <td>₹{purchase.totalAmount.toLocaleString()}</td>
                      <td>
                        <span className={`payment-badge ${purchase.paymentMethod.toLowerCase().replace(' ', '-')}`}>
                          {purchase.paymentMethod}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${purchase.orderStatus.toLowerCase()}`}>
                          {purchase.orderStatus}
                        </span>
                      </td>
                      <td>{new Date(purchase.purchaseDate).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

export default AdminLaptopPurchases;
