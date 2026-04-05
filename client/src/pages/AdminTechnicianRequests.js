import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api, { API_URL } from "../config/api";
import "./AdminAllOrders.css";

const AdminTechnicianRequests = () => {
  const navigate = useNavigate();
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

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
      fetchTechnicianRequests();
    } catch (err) {
      console.error("Auth check error:", err);
      navigate("/login");
    }
  }, [navigate]);

  const fetchTechnicianRequests = async () => {
    try {
      const res = await api.get("/users/admin/technician-requests");
      setTechnicians(res.data);
    } catch (err) {
      console.error("Error fetching technician requests:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (technicianId) => {
    if (!window.confirm("Are you sure you want to approve this technician?")) return;
    
    setActionLoading(true);
    try {
      await api.put(`/users/admin/approve-technician/${technicianId}`);
      alert("Technician approved successfully!");
      fetchTechnicianRequests();
    } catch (err) {
      console.error("Error approving technician:", err);
      alert(err.response?.data?.message || "Failed to approve technician");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (technicianId) => {
    if (!window.confirm("Are you sure you want to reject this technician?")) return;
    
    setActionLoading(true);
    try {
      await api.put(`/users/admin/reject-technician/${technicianId}`);
      alert("Technician rejected!");
      fetchTechnicianRequests();
    } catch (err) {
      console.error("Error rejecting technician:", err);
      alert(err.response?.data?.message || "Failed to reject technician");
    } finally {
      setActionLoading(false);
    }
  };

  const handleBackToDashboard = () => {
    navigate("/admin/dashboard");
  };

  if (loading) {
    return <div className="admin-loading">Loading...</div>;
  }

  return (
    <div className="admin-orders-wrapper">
      <aside className="sidebar">
        <h2 className="logo">Admin Panel</h2>
        <nav>
          <ul>
            <li onClick={handleBackToDashboard}>Dashboard</li>
            <li className="active">Technician Requests</li>
          </ul>
        </nav>
      </aside>

      <div className="admin-orders-main">
        <header className="dashboard-header">
          <h3>Technician Requests</h3>
        </header>

        <div className="orders-card">
          <h2>Pending Technician Requests</h2>
          
          {loading ? (
            <p className="no-orders">Loading...</p>
          ) : technicians.length === 0 ? (
            <p className="no-orders">No pending technician requests.</p>
          ) : (
            <div className="orders-table-wrapper">
              <div className="orders-table header">
                <div>Name</div>
                <div>Email</div>
                <div>Experience</div>
                <div>Specialization</div>
                <div>Documents</div>
                <div>Actions</div>
              </div>

              {technicians.map((tech) => (
                <div className="orders-table-row" key={tech._id}>
                  <div>{tech.name}</div>
                  <div>{tech.email}</div>
                  <div>{tech.yearsOfExperience} years</div>
                  <div>{tech.specialization?.join(", ") || "N/A"}</div>
                  <div>
                    {tech.documents && tech.documents.length > 0 ? (
                      <a 
                        href={`${API_URL}${tech.documents[0]}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="document-link"
                      >
                        View ({tech.documents.length})
                      </a>
                    ) : (
                      <span>No documents</span>
                    )}
                  </div>
                  <div className="action-buttons">
                    <button 
                      className="approve-btn"
                      onClick={() => handleApprove(tech._id)}
                      disabled={actionLoading}
                    >
                      Approve
                    </button>
                    <button 
                      className="decline-btn"
                      onClick={() => handleReject(tech._id)}
                      disabled={actionLoading}
                    >
                      Reject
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

export default AdminTechnicianRequests;
