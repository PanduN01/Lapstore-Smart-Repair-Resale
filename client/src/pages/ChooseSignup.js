import React from "react";
import { useNavigate } from "react-router-dom";
import "./ChooseSignup.css";

const ChooseSignup = () => {
  const navigate = useNavigate();

  return (
    <div className="choose-signup-page">
      <div className="choose-signup-container">
        <h1 className="choose-signup-title">Choose Your Account Type</h1>
        <p className="choose-signup-subtitle">
          Select how you want to use our platform
        </p>

        <div className="signup-options">
          {/* Customer Section */}
          <div className="signup-option-card customer-card">
            <div className="option-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <h2>Signup as Customer</h2>
            <p>Book laptop repair services easily.</p>
            <button
              className="signup-btn customer-btn"
              onClick={() => navigate("/signup")}
            >
              Signup as Customer
            </button>
          </div>

          {/* Technician Section */}
          <div className="signup-option-card technician-card">
            <div className="option-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
              </svg>
            </div>
            <h2>Signup as Technician</h2>
            <p>Join our platform and provide repair services.</p>
            <button
              className="signup-btn technician-btn"
              onClick={() => navigate("/technician-signup")}
            >
              Signup as Technician
            </button>
          </div>
        </div>

        <div className="back-to-login">
          <span>Already have an account? </span>
          <button className="back-link" onClick={() => navigate("/login")}>
            Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChooseSignup;
