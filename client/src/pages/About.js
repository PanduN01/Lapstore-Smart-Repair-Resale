import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMonitor, FiArrowLeft, FiShoppingCart, FiTool, FiArrowRight } from 'react-icons/fi';
import './InfoPages.css';

const About = () => {
  const navigate = useNavigate();
  return (
    <div className="info-page">
      <nav className="info-nav">
        <span className="info-logo" onClick={() => navigate('/')}>
          <FiMonitor /> Lapstore
        </span>
        <button className="info-back-btn" onClick={() => navigate('/')}>
          <FiArrowLeft style={{ marginRight: 6 }} /> Back to Home
        </button>
      </nav>

      <div className="info-hero">
        <div className="info-hero-orb orb-a" />
        <div className="info-hero-orb orb-b" />
        <span className="info-hero-badge">🏢 Established 2020</span>
        <h1>About <span>Lapstore</span></h1>
        <p>Your trusted partner for laptops, repairs, and second-hand deals — empowering millions with technology across India.</p>
      </div>

      <div className="info-container">
        <div className="info-section">
          <h2>Who We Are</h2>
          <p>Lapstore is a one-stop platform for everything laptop-related. Whether you're looking to buy a brand-new laptop, get your existing one repaired, sell your old device, or find a great second-hand deal — we've got you covered.</p>
          <p>We connect buyers, sellers, and certified technicians on a single trusted platform, making laptop ownership easier and more affordable for everyone.</p>
        </div>

        <div className="info-cards">
          <div className="info-card">
            <span className="info-card-icon">🎯</span>
            <h3>Our Mission</h3>
            <p>To make quality laptops accessible to everyone while providing reliable repair services through certified professionals.</p>
          </div>
          <div className="info-card">
            <span className="info-card-icon">👁️</span>
            <h3>Our Vision</h3>
            <p>To become India's most trusted laptop marketplace and repair platform, empowering millions of users with technology.</p>
          </div>
          <div className="info-card">
            <span className="info-card-icon">💎</span>
            <h3>Our Values</h3>
            <p>Transparency, quality, and customer satisfaction are at the core of everything we do at Lapstore.</p>
          </div>
        </div>

        <div className="info-section" style={{ marginTop: 48 }}>
          <h2><FiShoppingCart /> What We Offer</h2>
          <ul className="info-list">
            <li>🛒 <strong>New Laptop Sales</strong> — Top brands including Apple, Dell, HP, Lenovo, and Acer</li>
            <li>🔄 <strong>Second-Hand Marketplace</strong> — Verified pre-owned laptops at great prices</li>
            <li>🔧 <strong>Expert Repair Services</strong> — Certified technicians for all laptop issues</li>
            <li>💰 <strong>Sell Your Laptop</strong> — Get the best price for your old device</li>
            <li>🤖 <strong>AI Diagnostics</strong> — Free AI-powered laptop issue detection</li>
          </ul>
        </div>

        <div className="info-section">
          <h2><FiTool /> Our Numbers</h2>
          <div className="info-stats">
            <div className="info-stat"><span className="stat-num">3+</span><span className="stat-label">Happy Customers</span></div>
            <div className="info-stat"><span className="stat-num">3+</span><span className="stat-label">Certified Technicians</span></div>
            <div className="info-stat"><span className="stat-num">4+</span><span className="stat-label">Repairs Completed</span></div>
            <div className="info-stat"><span className="stat-num">1+</span><span className="stat-label">Laptops Sold</span></div>
          </div>
        </div>

        <div className="info-cta">
          <h2>Ready to Get Started?</h2>
          <p>Join thousands of satisfied customers today.</p>
          <button className="info-cta-btn" onClick={() => navigate('/shop-laptops')}>
            Browse Laptops <FiArrowRight />
          </button>
        </div>
      </div>

      <footer className="info-footer">
        <p>© {new Date().getFullYear()} Lapstore. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default About;
