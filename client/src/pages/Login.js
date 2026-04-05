import React, { useState } from "react";
import api from "../config/api";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter both email and password");
      return;
    }

    setLoading(true);

    try {
      console.log("Attempting login...");
      
      const res = await api.post('/auth/login', { email, password });

      console.log("Login response:", res.data);


      const profileProgress = res.data.user.profileProgress || 0;
      const profileCompletion = res.data.user.profileCompletion || 0;
      const userRole = res.data.user.role || 'customer';
      const isAdmin = res.data.user.isAdmin || false;
      const isApproved = res.data.user.isApproved || false;
      const profileCompleted = res.data.user.profileCompleted || false;
      const requestStatus = res.data.user.requestStatus || 'pending';
      const redirectTo = res.data.redirectTo;


      const userData = {
        id: res.data.user.id,
        name: res.data.user.name,
        email: res.data.user.email,
        role: userRole,
        profileProgress: profileProgress,
        profileCompletion: profileCompletion,
        isAdmin: isAdmin,
        isApproved: isApproved,
        profileCompleted: profileCompleted,
        requestStatus: requestStatus
      };
      
      login(userData, res.data.token);


      if (requestStatus === 'rejected') {
        setError("Your request was rejected. Contact admin.");
        return;
      }


      if (redirectTo) {
        navigate(redirectTo);
      } else if (isAdmin) {
        navigate("/admin/dashboard");
      } else if (userRole === "technician") {

        if (isApproved && requestStatus === 'approved') {
          navigate("/technician/dashboard");
        } else if (profileCompleted || requestStatus === 'pending') {
          navigate("/technician/profile-progress");
        } else {
          navigate("/profile");
        }
      } else if (profileProgress < 70) {
        navigate("/profile-progress");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Login error:", err);
      console.error("Error response:", err.response);
      console.error("Error request:", err.request);
      console.error("Error message:", err.message);
      

      if (err.response) {

        const status = err.response.status;
        const data = err.response.data;
        const message = data?.message;
        const serverError = data?.error;

        if (status === 400 || status === 401) {

          setError(message || "Invalid email or password");
        } else if (status === 403) {

          if (data?.accountDeactivated) {
            navigate('/account-deactivated', { 
              state: { email: data.user?.email, name: data.user?.name }
            });
            return;
          }

          setError(message || "Your request was rejected. Contact admin.");
        } else if (status === 429) {

          setError(message || "Too many login attempts. Please wait 15 minutes and try again.");
        } else if (status === 500) {

          if (serverError) {
            console.error("Server detailed error:", serverError);
            setError("Server error: " + serverError);
          } else {
            setError(message || "Server error. Please try again later.");
          }
        } else {
          setError(message || "Login failed");
        }
      } else if (err.request) {

        console.error('No response from server');
        setError("Cannot connect to server. Please make sure the backend is running on port 5000.");
      } else if (err.message) {

        if (err.message.includes('timeout')) {
          setError("Request timed out. Please try again.");
        } else {
          setError("Error: " + err.message);
        }
      } else {
        setError("An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="login-container single">
        <div className="form-box">
          <form onSubmit={handleLogin}>
            <h2>Login</h2>

            <div className="input-box">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            {error && (
              <p
                className="forgot-link"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot Password?
              </p>
            )}

            <button type="submit" className="btn" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>

            {error && <p className="error-msg">{error}</p>}
            
            <div className="signup-redirect">
              <span>Don't have an account? </span>
              <Link to="/choose-signup" className="signup-link">Signup</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
