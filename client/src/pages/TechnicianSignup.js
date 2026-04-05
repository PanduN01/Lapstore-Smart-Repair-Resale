import React, { useState } from "react";
import api from "../config/api";
import { useNavigate, Link } from "react-router-dom";
import "./TechnicianSignup.css";

const TechnicianSignup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    qualification: "",
    skills: "",
    experience: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // OTP verification state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    // Reset verification when email changes
    if (name === 'email' && (emailVerified || otpSent)) {
      setEmailVerified(false);
      setOtpSent(false);
      setOtp("");
    }
  };

  const handleSendOTP = async () => {
    if (!formData.email) { setError("Please enter your email first"); return; }
    setError(""); setMessage("");
    setOtpLoading(true);
    try {
      const res = await api.post("/auth/send-signup-otp", { email: formData.email });
      setMessage(res.data.message);
      setOtpSent(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send verification email");
    } finally { setOtpLoading(false); }
  };

  const handleVerifyOTP = async () => {
    if (!otp) { setError("Please enter the verification code"); return; }
    setError(""); setMessage("");
    setVerifyLoading(true);
    try {
      const res = await api.post("/auth/verify-signup-otp", { email: formData.email, otp });
      setMessage(res.data.message);
      setEmailVerified(true);
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed");
    } finally { setVerifyLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setMessage("");

    if (!emailVerified) { setError("Please verify your email first"); return; }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!formData.name || !formData.email || !formData.password || !formData.phone) {
      setError("All required fields must be filled");
      return;
    }

    setLoading(true);

    try {
      const res = await api.post("/auth/register/technician", {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        qualification: formData.qualification,
        skills: formData.skills,
        experience: formData.experience,
      });
      setMessage(res.data.message);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      console.log("Signup error:", err.response?.data);
      setError(err.response?.data?.message || err.response?.data?.error || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="technician-signup-page">
      <div className="technician-signup-container">
        <div className="signup-header">
          <h2>Technician Registration</h2>
          <p>Join our platform as a repair technician</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="input-box">
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="input-box">
              <input
                type="tel"
                name="phone"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="input-box" style={{ position: 'relative' }}>
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={emailVerified}
              style={emailVerified ? { borderColor: '#22c55e', paddingRight: '40px' } : {}}
            />
            {emailVerified && (
              <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#22c55e', fontSize: '18px', fontWeight: 'bold' }}>✓</span>
            )}
          </div>

          {/* Verify Email Button */}
          {!emailVerified && !otpSent && (
            <button
              type="button"
              className="btn"
              onClick={handleSendOTP}
              disabled={otpLoading || !formData.email}
              style={{ marginBottom: '16px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', fontSize: '13px', padding: '10px', width: '100%' }}
            >
              {otpLoading ? "Sending..." : "📧 Verify Email"}
            </button>
          )}

          {/* OTP Input */}
          {otpSent && !emailVerified && (
            <div style={{ marginBottom: '16px' }}>
              <div className="input-box">
                <input
                  type="text"
                  placeholder="Enter 6-digit verification code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  style={{ letterSpacing: '4px', textAlign: 'center', fontWeight: '700', fontSize: '18px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={handleVerifyOTP}
                  disabled={verifyLoading || otp.length !== 6}
                  style={{ flex: 1, background: 'linear-gradient(135deg, #10b981, #059669)', fontSize: '13px', padding: '10px' }}
                >
                  {verifyLoading ? "Verifying..." : "✓ Verify Code"}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={handleSendOTP}
                  disabled={otpLoading}
                  style={{ flex: 1, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', fontSize: '13px', padding: '10px' }}
                >
                  {otpLoading ? "Sending..." : "Resend Code"}
                </button>
              </div>
            </div>
          )}

          {emailVerified && (
            <p style={{ color: '#22c55e', fontSize: '13px', textAlign: 'center', marginBottom: '12px', fontWeight: '600' }}>
              ✅ Email verified successfully!
            </p>
          )}

          <div className="form-row">
            <div className="input-box">
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={6}
                disabled={!emailVerified}
              />
            </div>
            <div className="input-box">
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                minLength={6}
                disabled={!emailVerified}
              />
            </div>
          </div>

          <div className="input-box">
            <input
              type="text"
              name="qualification"
              placeholder="Qualification (e.g., ITI, Diploma in Electronics)"
              value={formData.qualification}
              onChange={handleChange}
              required
              disabled={!emailVerified}
            />
          </div>

          <div className="input-box">
            <input
              type="text"
              name="skills"
              placeholder="Technical Skills (e.g., Laptop Repair, Screen Replacement)"
              value={formData.skills}
              onChange={handleChange}
              required
              disabled={!emailVerified}
            />
          </div>

          <div className="input-box">
            <input
              type="number"
              name="experience"
              placeholder="Years of Experience"
              value={formData.experience}
              onChange={handleChange}
              required
              min="0"
              disabled={!emailVerified}
            />
          </div>

          <button type="submit" className="btn" disabled={loading || !emailVerified}>
            {loading ? "Registering..." : "Register as Technician"}
          </button>
        </form>

        {message && <p className="success-msg">{message}</p>}
        {error && <p className="error-msg">{error}</p>}

        <div className="link-container">
          <span>Already have an account? </span>
          <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
};

export default TechnicianSignup;
