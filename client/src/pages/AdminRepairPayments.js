import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './AdminRepairPayments.css';

const AdminRepairPayments = () => {
  const navigate = useNavigate();
  const [repairs, setRepairs] = useState([]);
  const [stats, setStats] = useState({ totalRevenue: 0, totalPayouts: 0, platformEarnings: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ paymentStatus: '', payoutStatus: '' });

  useEffect(() => {
    fetchRepairPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const fetchRepairPayments = async () => {
    try {
      const params = new URLSearchParams();
      if (filter.paymentStatus) params.append('paymentStatus', filter.paymentStatus);
      if (filter.payoutStatus) params.append('payoutStatus', filter.payoutStatus);

      const res = await api.get(`/repair/admin/payments?${params}`);
      setRepairs(res.data.repairs);
      setStats(res.data.stats);
    } catch (error) {
      console.error('Error fetching repair payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReleasePayout = async (repairId) => {
    if (!window.confirm('Release payout to technician?')) return;

    try {
      await api.post('/repair-workflow/admin/pay-technician', { repairId });
      alert('Payout released successfully');
      fetchRepairPayments();
    } catch (error) {
      console.error('Error releasing payout:', error);
      alert('Failed to release payout');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-repair-payments-page">
      <div className="payments-container">
        <button onClick={() => navigate('/admin/dashboard')} className="back-button">← Back to Dashboard</button>

        <h1>Repair Payments</h1>

        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Revenue</h3>
            <p className="stat-value">₹{stats.totalRevenue.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Total Payouts</h3>
            <p className="stat-value">₹{stats.totalPayouts.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Platform Earnings</h3>
            <p className="stat-value">₹{stats.platformEarnings.toLocaleString()}</p>
          </div>
        </div>

        <div className="filters">
          <select value={filter.paymentStatus} onChange={(e) => setFilter({ ...filter, paymentStatus: e.target.value })}>
            <option value="">All Payments</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
          <select value={filter.payoutStatus} onChange={(e) => setFilter({ ...filter, payoutStatus: e.target.value })}>
            <option value="">All Payouts</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        <div className="table-container">
          <table className="payments-table">
            <thead>
              <tr>
                <th>Repair ID</th>
                <th>Customer</th>
                <th>Technician</th>
                <th>Laptop</th>
                <th>Repair Price</th>
                <th>Platform Fee</th>
                <th>Tech Earnings</th>
                <th>Payment</th>
                <th>Payout</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {repairs.map(repair => (
                <tr key={repair._id}>
                  <td>{repair._id.slice(-6)}</td>
                  <td>{repair.customerId?.name || repair.fullName}</td>
                  <td>{repair.assignedTechnician?.name || 'N/A'}</td>
                  <td>{repair.laptopModel}</td>
                  <td>₹{repair.repairPrice.toLocaleString()}</td>
                  <td>₹{repair.platformFee.toLocaleString()}</td>
                  <td>₹{repair.technicianEarnings.toLocaleString()}</td>
                  <td><span className={`badge ${repair.paymentStatus}`}>{repair.paymentStatus}</span></td>
                  <td><span className={`badge ${repair.technicianPayoutStatus || repair.payoutStatus}`}>{repair.technicianPayoutStatus || repair.payoutStatus}</span></td>
                  <td>{new Date(repair.createdAt).toLocaleDateString()}</td>
                  <td>
                    {repair.paymentStatus === 'paid' && repair.technicianPayoutStatus === 'pending' && (
                      <button onClick={() => handleReleasePayout(repair._id)} className="release-btn">
                        Pay Technician
                      </button>
                    )}
                    {repair.technicianPayoutStatus === 'paid' && <span className="paid-text">✓ Paid</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {repairs.length === 0 && (
          <div className="empty-state">No repair payments found</div>
        )}
      </div>
    </div>
  );
};

export default AdminRepairPayments;
