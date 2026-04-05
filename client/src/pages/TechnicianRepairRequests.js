import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './TechnicianRepairRequests.css';

const TechnicianRepairRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApprovedRequests();
  }, []);

  const fetchApprovedRequests = async () => {
    try {
      const res = await api.get('/repair-booking/approved');
      setRequests(res.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="technician-repair-requests">
      <button onClick={() => navigate('/technician/dashboard')} className="back-button">← Back to Dashboard</button>
      <h1>Approved Repair Requests</h1>
      <p className="subtitle">Repairs approved by customers - ready to work on</p>

      {requests.length === 0 ? (
        <div className="empty-state">No approved repair requests yet</div>
      ) : (
        <div className="requests-table">
          <table>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Customer Name</th>
                <th>Laptop Model</th>
                <th>Service Type</th>
                <th>Preferred Date</th>
                <th>Repair Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(request => (
                <tr key={request._id}>
                  <td>#{request._id.substring(0, 8)}</td>
                  <td>{request.fullName}</td>
                  <td>{request.laptopModel}</td>
                  <td>{request.serviceType}</td>
                  <td>{new Date(request.preferredDate).toLocaleDateString()}</td>
                  <td>₹{request.repairPrice?.toLocaleString() || request.estimatedPrice?.toLocaleString()}</td>
                  <td>
                    <span className={`status-badge status-${request.status}`}>
                      {request.status === 'approved_by_user' ? 'In Progress' : request.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TechnicianRepairRequests;
