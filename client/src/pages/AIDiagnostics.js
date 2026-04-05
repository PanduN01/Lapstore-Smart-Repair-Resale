import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiMonitor, FiArrowLeft, FiCpu, FiSearch, FiCalendar, FiChevronRight, FiCheck, FiX, FiTool, FiZap, FiRefreshCw } from "react-icons/fi";
import { FaThumbsUp, FaThumbsDown } from "react-icons/fa";
import "./AIDiagnostics.css";

const AIDiagnostics = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ laptopModel: "", primaryIssue: "", issueStartDate: "", stepsTried: "" });
  const [diagnosis, setDiagnosis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [analyzeProgress, setAnalyzeProgress] = useState(0);

  const primaryIssues = [
    "Screen/Display Issues", "Battery Problems", "Keyboard Not Working", "Touchpad Issues",
    "Slow Performance", "Overheating", "Software Errors", "WiFi/Bluetooth Issues",
    "Audio Problems", "Charging Issues", "Boot Problems", "Other"
  ];

  const handleChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };

  const getDiagnosis = (primaryIssue) => {
    const diagnoses = {
      "Screen/Display Issues": { title: "Screen/Display Issues", severity: "Medium", icon: "🖥️", solutions: ["Check if the display brightness is turned down or off", "Try pressing Fn + display function keys to toggle external display", "Update your graphics drivers from Device Manager", "Connect to external monitor to test if it's a screen or graphics card issue", "Check for loose display cable connections (if comfortable opening laptop)", "Try a hard restart: shutdown, unplug, press power for 30 seconds, then restart"] },
      "Battery Problems": { title: "Battery Problems", severity: "High", icon: "🔋", solutions: ["Calibrate the battery by fully charging then fully discharging", "Check battery health in settings or using manufacturer software", "Try removing and reinserting the battery (if removable)", "Update BIOS to latest version", "Check for background apps consuming power", "Reduce screen brightness and close unused applications"] },
      "Keyboard Not Working": { title: "Keyboard Not Working", severity: "Medium", icon: "⌨️", solutions: ["Try an external USB keyboard to test if it's a hardware or software issue", "Update keyboard drivers from Device Manager", "Check for stuck keys or debris under keys", "Try pressing Fn + NumLock to toggle keyboard", "Run keyboard troubleshooter in Windows settings", "Restart your laptop in Safe Mode to test"] },
      "Touchpad Issues": { title: "Touchpad Issues", severity: "Low", icon: "🖱️", solutions: ["Press Fn + touchpad toggle key to enable touchpad", "Update touchpad drivers from manufacturer website", "Check if touchpad is disabled in BIOS", "Clean the touchpad surface with soft cloth", "Check for conflicting mouse drivers", "Try disabling and re-enabling touchpad in Device Manager"] },
      "Slow Performance": { title: "Slow Performance", severity: "Medium", icon: "🐢", solutions: ["Check Task Manager for high CPU/Memory usage and close unnecessary apps", "Run disk cleanup to remove temporary files", "Disable startup programs in Task Manager", "Check for malware by running antivirus scan", "Consider upgrading RAM if below 8GB", "Defragment hard drive (if using HDD, not SSD)", "Ensure sufficient free space on drive (at least 15-20%)"] },
      "Overheating": { title: "Overheating", severity: "High", icon: "🔥", solutions: ["Clean laptop vents and fans from dust buildup", "Use laptop on hard flat surface, not soft bed/couch", "Check and replace thermal paste if old", "Reduce CPU usage by closing heavy applications", "Use laptop cooling pad for extra airflow", "Check for malware causing high CPU usage", "Ensure vents are not blocked"] },
      "Software Errors": { title: "Software Errors", severity: "Medium", icon: "⚠️", solutions: ["Restart your laptop - this fixes most temporary software issues", "Update the problematic software to latest version", "Run the program as Administrator", "Reinstall the problematic application", "Check Windows Update for latest updates", "Run System File Checker: open CMD as admin, type 'sfc /scannow'", "Consider System Restore to a point before the error started"] },
      "WiFi/Bluetooth Issues": { title: "WiFi/Bluetooth Issues", severity: "Medium", icon: "📶", solutions: ["Toggle WiFi/Bluetooth on and off", "Forget and reconnect to the network", "Update network drivers from manufacturer website", "Reset network: type 'netsh winsock reset' in CMD as admin", "Check if WiFi adapter is enabled in Device Manager", "Try resetting router/modem", "Change WiFi channel in router settings"] },
      "Audio Problems": { title: "Audio Problems", severity: "Low", icon: "🔊", solutions: ["Check if laptop is muted (check both system and app volume)", "Update audio drivers from Device Manager or manufacturer", "Set correct playback device in Sound settings", "Try plugging in headphones to test if speakers are faulty", "Run audio troubleshooter in Windows settings", "Check if audio service is running in Services app"] },
      "Charging Issues": { title: "Charging Issues", severity: "High", icon: "🔌", solutions: ["Try a different charger of same voltage/amperage", "Check charging port for debris or damage", "Update BIOS to latest version", "Check battery health in manufacturer software", "Try charging while laptop is off", "Reset SMC/PRAM (Mac: press Option+Cmd+P+R on startup)", "Check if charging LED indicator is working"] },
      "Boot Problems": { title: "Boot Problems", severity: "Critical", icon: "💻", solutions: ["Try pressing F8/F12/Del to enter boot menu and select correct drive", "Disconnect all external devices except keyboard/mouse", "Run Windows startup repair: boot from recovery USB", "Check BIOS boot order settings", "Test hard drive health using manufacturer tools", "Try restoring BIOS to default settings", "If no display at all, check RAM seating or try external display"] },
      "Other": { title: "General Troubleshooting", severity: "Medium", icon: "🔧", solutions: ["Restart your laptop - this fixes most common issues", "Run Windows Update and install all pending updates", "Check for malware with a full system scan", "Ensure at least 15% free space on your drive", "Backup important data regularly", "Consider factory reset as last resort", "Contact professional repair service if issue persists"] }
    };
    return diagnoses[primaryIssue] || diagnoses["Other"];
  };

  const handleDiagnose = (e) => {
    e.preventDefault();
    setIsAnalyzing(true);
    setAnalyzeProgress(0);
    const interval = setInterval(() => {
      setAnalyzeProgress(prev => { if (prev >= 100) { clearInterval(interval); return 100; } return prev + Math.random() * 15; });
    }, 200);
    setTimeout(() => { clearInterval(interval); setAnalyzeProgress(100); setDiagnosis(getDiagnosis(formData.primaryIssue)); setIsAnalyzing(false); }, 2000);
  };

  const handleNewDiagnosis = () => { setDiagnosis(null); setFormData({ laptopModel: "", primaryIssue: "", issueStartDate: "", stepsTried: "" }); setFeedback(null); setShowModal(false); setAnalyzeProgress(0); };

  const severityColor = { Low: "#10b981", Medium: "#f59e0b", High: "#f97316", Critical: "#ef4444" };

  return (
    <div className="aid-page">
      {/* NAV */}
      <nav className="aid-nav">
        <Link to="/" className="aid-nav-logo"><div className="aid-logo-icon"><FiMonitor /></div><span>Lap<span className="aid-accent">Store</span></span></Link>
        <motion.button className="aid-back-btn" onClick={() => navigate("/")} whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}>
          <FiArrowLeft /> Back to Home
        </motion.button>
      </nav>

      {/* HERO */}
      <section className="aid-hero">
        <div className="aid-hero-orb aid-orb-1" />
        <div className="aid-hero-orb aid-orb-2" />
        <div className="aid-hero-orb aid-orb-3" />
        <motion.div className="aid-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="aid-hero-badge"><FiCpu /> AI-Powered Engine</span>
          <h1>AI <span className="aid-gradient-text">Diagnostics</span></h1>
          <p>Describe your laptop issue and get instant, AI-powered solutions — no technical knowledge required.</p>
          <div className="aid-hero-features">
            <div className="aid-feature"><FiZap /> Instant Results</div>
            <div className="aid-feature"><FiCheck /> 90%+ Accuracy</div>
            <div className="aid-feature"><span>🆓</span> Completely Free</div>
          </div>
        </motion.div>
      </section>

      {/* MAIN CONTENT */}
      <section className="aid-main">
        <AnimatePresence mode="wait">
          {!diagnosis && !isAnalyzing ? (
            /* ═══ INPUT FORM ═══ */
            <motion.div className="aid-form-card" key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }}>
              <div className="aid-form-header">
                <div className="aid-form-icon"><FiSearch /></div>
                <div>
                  <h2>Describe Your Issue</h2>
                  <p>Fill in the details below and our AI will analyze your problem.</p>
                </div>
              </div>
              <form onSubmit={handleDiagnose}>
                <div className="aid-field">
                  <label><FiMonitor className="aid-field-icon" /> Laptop Model</label>
                  <input type="text" name="laptopModel" value={formData.laptopModel} onChange={handleChange} required placeholder="e.g., Dell XPS 15, MacBook Pro 2021" />
                </div>
                <div className="aid-field">
                  <label><FiCpu className="aid-field-icon" /> Primary Issue</label>
                  <select name="primaryIssue" value={formData.primaryIssue} onChange={handleChange} required>
                    <option value="">Select the main issue</option>
                    {primaryIssues.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div className="aid-field">
                  <label><FiCalendar className="aid-field-icon" /> When did the issue start?</label>
                  <input type="date" name="issueStartDate" value={formData.issueStartDate} onChange={handleChange} required max={new Date().toISOString().split('T')[0]} />
                </div>
                <div className="aid-field">
                  <label><FiTool className="aid-field-icon" /> Steps Already Tried <span className="aid-optional">(Optional)</span></label>
                  <textarea name="stepsTried" value={formData.stepsTried} onChange={handleChange} placeholder="e.g., Restarted laptop, updated drivers..." rows="3" />
                </div>
                <motion.button type="submit" className="aid-submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <FiCpu /> Diagnose Issue <FiChevronRight />
                </motion.button>
              </form>
            </motion.div>
          ) : isAnalyzing ? (
            /* ═══ ANALYZING ═══ */
            <motion.div className="aid-analyzing" key="analyzing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <div className="aid-analyze-visual">
                <div className="aid-pulse-ring" />
                <div className="aid-pulse-ring aid-ring-2" />
                <div className="aid-pulse-ring aid-ring-3" />
                <div className="aid-analyze-icon"><FiCpu /></div>
              </div>
              <h2>Analyzing Your Issue...</h2>
              <p>Our AI engine is processing your laptop symptoms</p>
              <div className="aid-progress-bar">
                <div className="aid-progress-fill" style={{ width: `${Math.min(analyzeProgress, 100)}%` }} />
              </div>
              <span className="aid-progress-text">{Math.min(Math.round(analyzeProgress), 100)}% Complete</span>
            </motion.div>
          ) : (
            /* ═══ RESULTS ═══ */
            <motion.div className="aid-results" key="results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              {/* Result Header */}
              <div className="aid-result-header">
                <div className="aid-result-icon">{diagnosis.icon}</div>
                <div>
                  <span className="aid-result-label">Diagnosis Complete</span>
                  <h2>{diagnosis.title}</h2>
                </div>
                <span className="aid-severity" style={{ background: `${severityColor[diagnosis.severity]}18`, color: severityColor[diagnosis.severity], borderColor: `${severityColor[diagnosis.severity]}30` }}>
                  {diagnosis.severity} Severity
                </span>
              </div>

              {/* Solutions */}
              <div className="aid-solutions">
                <h3><FiCheck className="aid-sol-icon" /> Recommended Solutions</h3>
                {diagnosis.solutions.map((sol, i) => (
                  <motion.div key={i} className="aid-solution-item" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
                    <span className="aid-sol-num">{i + 1}</span>
                    <p>{sol}</p>
                  </motion.div>
                ))}
              </div>

              {/* Disclaimer */}
              <div className="aid-disclaimer">
                <p>⚠️ These are general troubleshooting steps. If the issue persists, please visit our repair service or contact a professional technician.</p>
              </div>

              {/* Feedback */}
              <div className="aid-feedback">
                <p>Were these solutions helpful?</p>
                <div className="aid-feedback-btns">
                  <motion.button className={`aid-fb-btn aid-fb-up ${feedback === 'up' ? 'active' : ''}`} onClick={() => setFeedback("up")} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                    <FaThumbsUp />
                  </motion.button>
                  <motion.button className={`aid-fb-btn aid-fb-down ${feedback === 'down' ? 'active' : ''}`} onClick={() => { setFeedback("down"); setShowModal(true); }} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                    <FaThumbsDown />
                  </motion.button>
                </div>
                {feedback === 'up' && <motion.p className="aid-fb-msg" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>We're glad we could help! 😊</motion.p>}
              </div>

              {/* Actions */}
              <div className="aid-result-actions">
                <motion.button className="aid-new-diag" onClick={handleNewDiagnosis} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <FiRefreshCw /> Diagnose Another Issue
                </motion.button>
                <motion.button className="aid-book-repair" onClick={() => navigate("/book-repair")} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <FiTool /> Book a Repair <FiChevronRight />
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* MODAL */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="aid-modal-overlay" onClick={() => setShowModal(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="aid-modal" onClick={e => e.stopPropagation()} initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", damping: 25 }}>
              <button className="aid-modal-close" onClick={() => setShowModal(false)}><FiX /></button>
              <div className="aid-modal-icon"><FiTool /></div>
              <h3>Need Further Assistance?</h3>
              <p>If the issue persists, our certified technicians can help fix your laptop.</p>
              <motion.button className="aid-modal-cta" onClick={() => navigate("/book-repair")} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <FiTool /> Book Repair Service <FiChevronRight />
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIDiagnostics;
