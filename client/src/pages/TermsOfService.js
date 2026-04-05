import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMonitor, FiArrowLeft } from 'react-icons/fi';
import './InfoPages.css';

const TermsOfService = () => {
  const navigate = useNavigate();

  const sections = [
    { num: '1', title: 'Acceptance of Terms', content: 'By accessing or using Lapstore ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.' },
    { num: '2', title: 'Use of the Platform', content: 'You agree to use Lapstore only for lawful purposes. You must not:', list: [
      'Post false, misleading, or fraudulent listings',
      'Attempt to hack, disrupt, or damage the platform',
      'Use the platform to harass or harm other users',
      'Violate any applicable local, national, or international laws'
    ]},
    { num: '3', title: 'Marketplace Listings', content: 'Sellers are responsible for the accuracy of their listings. Lapstore reserves the right to remove any listing that violates our policies. All second-hand laptop listings are subject to admin verification before going live.' },
    { num: '4', title: 'Payments & Refunds', content: 'All payments are processed securely through Razorpay. For marketplace (second-hand) purchases, refunds are subject to the seller\'s agreement. For admin-listed laptops, refunds are processed within 7 business days if the product is returned in original condition.' },
    { num: '5', title: 'Repair Services', content: 'Repair bookings are subject to technician availability. Lapstore is not liable for any data loss during repair. We recommend backing up your data before submitting your device for repair.' },
    { num: '6', title: 'Seller Wallet & Payouts', content: 'Seller earnings are credited to their Lapstore wallet after a successful sale, minus a 5% platform commission. Withdrawal requests are processed within 24–48 business hours. Lapstore reserves the right to hold funds in case of disputes.' },
    { num: '7', title: 'Intellectual Property', content: 'All content on Lapstore including logos, text, and images is the property of Lapstore. You may not reproduce or distribute any content without prior written permission.' },
    { num: '8', title: 'Limitation of Liability', content: 'Lapstore is not liable for any indirect, incidental, or consequential damages arising from the use of our platform. Our maximum liability is limited to the amount paid for the specific transaction in question.' },
    { num: '9', title: 'Changes to Terms', content: 'We reserve the right to modify these terms at any time. Continued use of the platform after changes constitutes acceptance of the new terms.' },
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
        <span className="info-hero-badge">📋 Legal Document</span>
        <h1>Terms of <span>Service</span></h1>
        <p>Last updated: January 2025. Please read these terms carefully before using Lapstore.</p>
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
            </div>
          ))}
          <div className="legal-section">
            <h2><span className="legal-num">10</span> Contact</h2>
            <p>For any questions about these terms, contact us at <strong>legal@lapstore.in</strong> or visit our <span className="legal-link" onClick={() => navigate('/contact')}>Contact page</span>.</p>
          </div>
        </div>
      </div>

      <footer className="info-footer">
        <p>© {new Date().getFullYear()} Lapstore. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default TermsOfService;
