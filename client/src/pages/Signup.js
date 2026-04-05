import React, { useState } from "react";
import api from "../config/api";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

const Signup = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // OTP verification state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  const handleSendOTP = async () => {
    if (!email) { setError("Please enter your email first"); return; }
    setError(""); setMessage("");
    setOtpLoading(true);
    try {
      const res = await api.post("/auth/send-signup-otp", { email });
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
      const res = await api.post("/auth/verify-signup-otp", { email, otp });
      setMessage(res.data.message);
      setEmailVerified(true);
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed");
    } finally { setVerifyLoading(false); }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!emailVerified) { setError("Please verify your email first"); return; }
    setError(""); setMessage("");

    try {
      const res = await api.post("/auth/register", { name, email, password });
      setMessage(res.data.message || "Registration successful! Please login.");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  // Reset verification when email changes
  const handleEmailChange = (val) => {
    setEmail(val);
    if (emailVerified || otpSent) {
      setEmailVerified(false);
      setOtpSent(false);
      setOtp("");
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="login-container single">
        <div className="form-box">
          <form onSubmit={handleSignup}>
            <h2>Create Account</h2>

            <div className="input-box">
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="input-box" style={{ position: 'relative' }}>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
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
                disabled={otpLoading || !email}
                style={{ marginBottom: '16px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', fontSize: '13px', padding: '10px' }}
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

            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                disabled={!emailVerified}
              />
            </div>

            <button type="submit" className="btn" disabled={!emailVerified}>Signup</button>

            {error && <p className="error-msg">{error}</p>}
            {message && <p className="error-msg success">{message}</p>}

            <div className="signup-redirect">
              <span>Already have an account? </span>
              <Link to="/login" className="signup-link">Login</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signup;
