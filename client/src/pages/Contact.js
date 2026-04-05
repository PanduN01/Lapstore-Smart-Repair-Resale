import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMonitor, FiArrowLeft } from 'react-icons/fi';
import './InfoPages.css';

const Contact = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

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
        <span className="info-hero-badge">📞 Get In Touch</span>
        <h1>Contact <span>Us</span></h1>
        <p>We're here to help. Reach out to us anytime — we respond within 24 hours.</p>
      </div>

      <div className="info-container">
        <div className="contact-grid">
          <div className="contact-details">
            <h2>Reach Us At</h2>
            <div className="contact-item">
              <span className="contact-icon">📍</span>
              <div>
                <strong>Address</strong>
                <p>Bindra complex Mahakali Caves Road<br />Pune, Maharashtra - 411001</p>
              </div>
            </div>
            <div className="contact-item">
              <span className="contact-icon">📞</span>
              <div>
                <strong>Phone</strong>
                <p>+91 89760 36713 / 9161277361</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Mon–Sat, 9am–7pm</p>
              </div>
            </div>
            <div className="contact-item">
              <span className="contact-icon">📧</span>
              <div>
                <strong>Email</strong>
                <p>lapstoresupport@gmail.com</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>We reply within 24 hours</p>
              </div>
            </div>
            <div className="contact-item">
              <span className="contact-icon">🕐</span>
              <div>
                <strong>Business Hours</strong>
                <p>Monday – Saturday: 9:00 AM – 7:00 PM</p>
                <p>Sunday: 10:00 AM – 4:00 PM</p>
              </div>
            </div>
          </div>

          <div className="contact-form-box">
            <h2>Send a Message</h2>
            {submitted ? (
              <div className="contact-success">
                <span>✅</span>
                <h3>Message Sent!</h3>
                <p>Thank you for reaching out. We'll get back to you within 24 hours.</p>
                <button onClick={() => setSubmitted(false)}>Send Another</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="contact-form">
                <input type="text" placeholder="Your Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                <input type="email" placeholder="Your Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                <input type="text" placeholder="Subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required />
                <textarea placeholder="Your message..." rows="5" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required />
                <button type="submit">Send Message →</button>
              </form>
            )}
          </div>
        </div>
      </div>

      <footer className="info-footer">
        <p>© {new Date().getFullYear()} Lapstore. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Contact;
