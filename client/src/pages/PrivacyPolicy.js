import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMonitor, FiArrowLeft } from 'react-icons/fi';
import './InfoPages.css';

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  const sections = [
    { num: '1', title: 'Information We Collect', content: 'We collect the following types of information when you use Lapstore:', list: [
      '📧 Account Information — Name, email address, phone number, and password',
      '👤 Profile Information — Address, date of birth, gender, and profile photo',
      '💳 Transaction Data — Purchase history, payment details (processed securely via Razorpay), and order information',
      '📱 Device Information — IP address, browser type, and usage data',
      '📸 Listing Data — Laptop details, images, and videos you upload when selling',
    ]},
    { num: '2', title: 'How We Use Your Information', content: 'We use your information to:', list: [
      'Process orders, payments, and repair bookings',
      'Send order confirmations and service updates via email',
      'Connect buyers with sellers on the marketplace',
      'Improve our platform and personalize your experience',
      'Prevent fraud and ensure platform security',
      'Comply with legal obligations',
    ]},
    { num: '3', title: 'Data Sharing', content: 'We do not sell your personal data. We may share your information with:', list: [
      '🔒 Payment Processors — Razorpay for secure payment processing',
      '📨 Email Services — Brevo SMTP for transactional emails',
      '☁️ Cloud Storage — Cloudinary for image and video storage',
      '⚖️ Law Enforcement — When required by law or to protect our rights',
    ]},
    { num: '4', title: 'Data Security', content: 'We implement industry-standard security measures including:', list: [
      'JWT-based authentication with short-lived access tokens',
      'Bcrypt password hashing',
      'HTTPS encryption for all data in transit',
      'Rate limiting to prevent brute-force attacks',
      'NoSQL injection prevention',
    ]},
    { num: '5', title: 'Cookies', content: 'We use cookies to maintain your login session (refresh token stored as an httpOnly cookie). We do not use tracking or advertising cookies. You can disable cookies in your browser settings, but this may affect platform functionality.' },
    { num: '6', title: 'Your Rights', content: 'You have the right to:', list: [
      'Access the personal data we hold about you',
      'Request correction of inaccurate data',
      'Request deletion of your account and data',
      'Withdraw consent for marketing communications',
    ], extra: 'To exercise these rights, contact us at privacy@lapstore.in' },
    { num: '7', title: 'Data Retention', content: 'We retain your data for as long as your account is active. Transaction records are kept for 7 years for legal compliance. You may request account deletion at any time.' },
  ];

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
        <span className="info-hero-badge">🛡️ Your Data Matters</span>
        <h1>Privacy <span>Policy</span></h1>
        <p>Last updated: January 2025. Your privacy is important to us — here's how we protect it.</p>
      </div>

      <div className="info-container">
        <div className="legal-content">
          {sections.map(s => (
            <div key={s.num} className="legal-section">
              <h2><span className="legal-num">{s.num}</span> {s.title}</h2>
              <p>{s.content}</p>
              {s.list && (
                <ul>
                  {s.list.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              )}
              {s.extra && <p style={{ marginTop: 8 }}>📬 {s.extra}</p>}
            </div>
          ))}
          <div className="legal-section">
            <h2><span className="legal-num">8</span> Contact Us</h2>
            <p>For privacy-related queries, contact our Data Protection Officer at <strong>privacy@lapstore.in</strong> or visit our <span className="legal-link" onClick={() => navigate('/contact')}>Contact page</span>.</p>
          </div>
        </div>
      </div>

      <footer className="info-footer">
        <p>© {new Date().getFullYear()} Lapstore. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
