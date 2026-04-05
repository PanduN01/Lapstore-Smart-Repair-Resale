import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/api";
import "./AdminManageUsers.css";

const AdminManageTechnicians = () => {
  const navigate = useNavigate();
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadTechnicians = async () => {
      try {
        setLoading(true);
        const res = await api.get("/users/admin/technicians");
        setTechnicians(res.data);
      } catch (err) {
        console.error("Error fetching technicians:", err);
        setError("Failed to load technicians");
      } finally {
        setLoading(false);
      }
    };
    loadTechnicians();
  }, []);

  const handleDeactivate = async (technicianId) => {
    if (!window.confirm("Are you sure you want to deactivate this technician?")) {
      return;
    }

    try {
      const res = await api.put(`/users/admin/deactivate-technician/${technicianId}`);
      setSuccess(res.data.message);
      // Remove from list
      setTechnicians(technicians.filter(t => t._id !== technicianId));
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error deactivating technician:", err);
      setError("Failed to deactivate technician");
      setTimeout(() => setError(""), 3000);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  if (loading) {
    return <div className="admin-loading">Loading technicians...</div>;
  }

  return (
    <div className="admin-dashboard">
      {/* Top Bar */}
      <header className="admin-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <button 
            onClick={() => navigate("/admin/dashboard")}
            style={{ background: "none", border: "none", color: "white", cursor: "pointer", fontSize: "20px" }}
          >
            ← Back
          </button>
          <h1 className="admin-title">Manage Technicians</h1>
        </div>
        <button onClick={() => {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        }} className="logout-btn">Logout</button>
      </header>

      {/* Main Content */}
      <main className="admin-content">
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <div className="users-table-container">
          {technicians.length === 0 ? (
            <div className="no-users">
              <p>No approved technicians found.</p>
            </div>
          ) : (
            <table className="users-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Experience</th>
                  <th>Specialization</th>
                  <th>Approved Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {technicians.map((tech) => (
                  <tr key={tech._id}>
                    <td>{tech.name}</td>
                    <td>{tech.email}</td>
                    <td>{tech.mobile || "N/A"}</td>
                    <td>{tech.yearsOfExperience || 0} years</td>
                    <td>{tech.specialization?.join(", ") || "N/A"}</td>
                    <td>{formatDate(tech.updatedAt)}</td>
                    <td>
                      <button
                        className="deactivate-btn"
                        onClick={() => handleDeactivate(tech._id)}
                      >
                        Deactivate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminManageTechnicians;
