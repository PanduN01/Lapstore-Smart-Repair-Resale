import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMonitor, FiArrowLeft, FiCpu, FiZap, FiArrowRight, FiTarget, FiShield } from 'react-icons/fi';
import './AIDiagnosticsInfo.css';

const AIDiagnosticsInfo = () => {
  const navigate = useNavigate();

  const steps = [
    { icon: '📝', title: 'Describe Your Issue', desc: 'Tell us what problem you are facing with your laptop — slow performance, overheating, screen issues, battery drain, or anything else.' },
    { icon: '🤖', title: 'AI Analyzes the Problem', desc: 'Our AI engine processes your description and matches it against thousands of known laptop issues and their root causes.' },
    { icon: '📋', title: 'Get Instant Diagnosis', desc: 'Within seconds, you receive a detailed diagnosis identifying the likely cause of your problem.' },
    { icon: '💡', title: 'Receive Recommendations', desc: 'The AI suggests whether you can fix it yourself, need a software fix, or require professional repair.' },
    { icon: '🔧', title: 'Book a Repair (Optional)', desc: 'If professional help is needed, you can directly book a repair with one of our certified technicians.' },
  ];

  const issues = [
    { icon: '🐢', title: 'Slow Performance', desc: 'Detects RAM issues, background processes, malware, or storage problems causing slowdowns.' },
    { icon: '🔥', title: 'Overheating', desc: 'Identifies blocked vents, failing fans, thermal paste degradation, or CPU overload.' },
    { icon: '🖥️', title: 'Screen Problems', desc: 'Diagnoses dead pixels, backlight failure, GPU issues, or loose display cables.' },
    { icon: '🔋', title: 'Battery Issues', desc: 'Detects battery health degradation, charging circuit problems, or power management issues.' },
    { icon: '📶', title: 'WiFi / Connectivity', desc: 'Identifies driver issues, hardware failures, or interference causing network problems.' },
    { icon: '💾', title: 'Storage & Boot Issues', desc: 'Detects failing hard drives, corrupted OS, or SSD errors causing boot failures.' },
  ];

  return (
    <div className="aidi-page">
      {/* NAV */}
      <nav className="aidi-nav">
        <Link to="/" className="aidi-nav-logo"><div className="aidi-logo-icon"><FiMonitor /></div><span>Lap<span className="aidi-accent">Store</span></span></Link>
        <motion.button className="aidi-back-btn" onClick={() => navigate("/")} whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}>
          <FiArrowLeft /> Back to Home
        </motion.button>
      </nav>

      {/* HERO */}
      <section className="aidi-hero">
        <div className="aidi-hero-orb aidi-orb-1" />
        <div className="aidi-hero-orb aidi-orb-2" />
        <div className="aidi-hero-orb aidi-orb-3" />
        <motion.div className="aidi-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="aidi-hero-badge"><FiCpu /> AI-Powered</span>
          <h1>AI <span className="aidi-gradient-text">Diagnostics</span></h1>
          <p>Free, instant laptop issue detection powered by artificial intelligence. No technical knowledge required.</p>
          <motion.button className="aidi-hero-cta" onClick={() => navigate('/ai-diagnostics')} whileHover={{ scale: 1.05, boxShadow: "0 10px 40px rgba(139,92,246,0.4)" }} whileTap={{ scale: 0.95 }}>
            <FiCpu /> Try AI Diagnostics Free <FiArrowRight />
          </motion.button>
        </motion.div>
      </section>

      {/* WHAT IS IT */}
      <section className="aidi-section">
        <div className="aidi-container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="aidi-section-title">What is <span className="aidi-gradient-text">AI Diagnostics</span>?</h2>
            <div className="aidi-text-card">
              <p>Lapstore's AI Diagnostics tool uses machine learning to analyze your laptop symptoms and identify the root cause of problems. Instead of guessing what's wrong or paying for an unnecessary service visit, our AI gives you an accurate diagnosis in seconds — completely free.</p>
              <p>The tool is trained on thousands of real laptop issues and repair cases, making it highly accurate for common problems across all major brands including Dell, HP, Lenovo, Apple, and Acer.</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="aidi-section aidi-section-alt">
        <div className="aidi-container">
          <motion.h2 className="aidi-section-title" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            How It <span className="aidi-gradient-text">Works</span>
          </motion.h2>
          <div className="aidi-steps">
            {steps.map((step, i) => (
              <motion.div key={i} className="aidi-step" initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <div className="aidi-step-num">{i + 1}</div>
                <div className="aidi-step-icon">{step.icon}</div>
                <div className="aidi-step-content">
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ISSUES WE DIAGNOSE */}
      <section className="aidi-section">
        <div className="aidi-container">
          <motion.h2 className="aidi-section-title" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            Issues We Can <span className="aidi-gradient-text">Diagnose</span>
          </motion.h2>
          <div className="aidi-issues-grid">
            {issues.map((issue, i) => (
              <motion.div key={i} className="aidi-issue-card" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} whileHover={{ y: -6 }}>
                <span className="aidi-issue-emoji">{issue.icon}</span>
                <h3>{issue.title}</h3>
                <p>{issue.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY USE IT */}
      <section className="aidi-section aidi-section-alt">
        <div className="aidi-container">
          <motion.h2 className="aidi-section-title" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            Why Use <span className="aidi-gradient-text">AI Diagnostics</span>?
          </motion.h2>
          <div className="aidi-why-grid">
            {[
              { icon: <FiZap />, title: "Instant Results", desc: "Get your diagnosis in under 30 seconds. No waiting, no appointments needed.", color: "#f59e0b" },
              { icon: <FiShield />, title: "Completely Free", desc: "No charges, no sign-up required. Use it as many times as you need.", color: "#10b981" },
              { icon: <FiTarget />, title: "High Accuracy", desc: "Trained on thousands of real cases with over 90% accuracy for common issues.", color: "#6366f1" },
            ].map((item, i) => (
              <motion.div key={i} className="aidi-why-card" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} whileHover={{ y: -6 }}>
                <div className="aidi-why-icon" style={{ background: `${item.color}15`, color: item.color }}>{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="aidi-cta-section">
        <motion.div className="aidi-cta" initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
          <h2>Ready to Diagnose Your Laptop?</h2>
          <p>It's free, fast, and requires no technical knowledge.</p>
          <motion.button className="aidi-cta-btn" onClick={() => navigate('/ai-diagnostics')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <FiCpu /> Start Free Diagnosis <FiArrowRight />
          </motion.button>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="aidi-footer">
        <p>© {new Date().getFullYear()} Lapstore. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default AIDiagnosticsInfo;
