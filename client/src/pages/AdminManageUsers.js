import React, { useState, useEffect } from "react";
import api from "../config/api";
import { useNavigate } from "react-router-dom";
import "./AdminManageUsers.css";

const AdminManageUsers = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users/users");
      setUsers(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching users:", err);
      setError("Failed to load users");
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/admin/dashboard");
  };

  const handleDelete = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete user "${userName}"?`)) {
      return;
    }

    try {
      await api.delete(`/users/users/${userId}`);
      
      // Refresh the users list after deletion
      fetchUsers();
      alert("User deleted successfully!");
    } catch (err) {
      console.error("Error deleting user:", err);
      const errorMessage = err.response?.data?.message || "Failed to delete user";
      alert(errorMessage);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="manage-users-page">
        <div className="loading">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="manage-users-page">
      <div className="manage-users-container">
        <div className="page-header">
          <button className="back-btn" onClick={handleBack}>
            ← Back to Dashboard
          </button>
          <h1>Manage Users</h1>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Admin</th>
                <th>Joined Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length > 0 ? (
                users.map((user, index) => (
                  <tr key={user._id}>
                    <td>{index + 1}</td>
                    <td className="user-name">{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`badge ${user.isAdmin ? "admin" : "user"}`}>
                        {user.isAdmin ? "Admin" : "User"}
                      </span>
                    </td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td>
                      <button 
                        className="delete-btn" 
                        onClick={() => handleDelete(user._id, user.name)}
                        disabled={user.isAdmin}
                        title={user.isAdmin ? "Cannot delete admin users" : "Delete user"}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="no-users">
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="users-count">
          Total Users: {users.length}
        </div>
      </div>
    </div>
  );
};

export default AdminManageUsers;
