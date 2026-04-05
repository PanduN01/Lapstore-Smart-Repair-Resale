import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiMonitor, FiTool, FiUser, FiMail, FiCalendar, FiChevronRight, FiArrowLeft, FiUpload, FiX, FiCheck, FiAlertCircle, FiVideo } from "react-icons/fi";
import api from '../config/api';
import "./BookRepair.css";

const BookRepair = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "", email: "", laptopModel: "", serviceType: "", issueDescription: "", preferredDate: ""
  });
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [videoName, setVideoName] = useState("");
  const [videoError, setVideoError] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeStep, setActiveStep] = useState(1);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (!token || !userStr) { alert("Please login first to book a repair appointment!"); navigate("/login"); return; }
    try {
      const userData = JSON.parse(userStr);
      setFormData(prev => ({ ...prev, fullName: userData.name || "", email: userData.email || "" }));
    } catch (err) { console.error("Error parsing user data:", err); }
  }, [navigate]);

  const serviceTypes = [
    "Screen Replacement", "Battery Replacement", "Keyboard Repair",
    "Hard Drive/SSD Upgrade", "RAM Upgrade", "Software Issues",
    "Virus Removal", "Water Damage", "Overheating Problem", "Other"
  ];

  const isOther = formData.serviceType === 'Other';

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };

    // Clear description & video when switching away from "Other"
    if (name === 'serviceType' && value !== 'Other') {
      updated.issueDescription = '';
    }

    setFormData(updated);

    if (name === "laptopModel" && value) setActiveStep(2);
    if (name === "serviceType" && value) setActiveStep(3);
    if (name === "issueDescription" && value) setActiveStep(3);
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    setVideoError("");
    if (!file) return;
    const allowedTypes = ["video/mp4", "video/webm", "video/quicktime"];
    if (!allowedTypes.includes(file.type)) { setVideoError("Only video files are allowed (mp4, webm, mov)"); return; }
    if (file.size > 50 * 1024 * 1024) { setVideoError("File size must be less than 50MB"); return; }
    setSelectedVideo(file);
    setVideoName(file.name);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleRemoveVideo = () => { setSelectedVideo(null); setVideoPreview(null); setVideoName(""); setVideoError(""); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) { alert("Please login first!"); navigate("/login"); return; }

    // Frontend validation for "Other"
    if (isOther) {
      if (!formData.issueDescription.trim()) {
        setMessage({ type: "error", text: "Please describe the issue when selecting 'Other' service type." });
        return;
      }
      if (!selectedVideo) {
        setMessage({ type: "error", text: "Please upload a video showing the issue when selecting 'Other' service type." });
        return;
      }
    }

    setMessage({ type: "", text: "" });
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([k, v]) => fd.append(k, v));
      if (selectedVideo) fd.append("issueVideo", selectedVideo);
      const res = await api.post("/repairs", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMessage({ type: "success", text: res.data.message });
      setFormData({ fullName: "", email: "", laptopModel: "", serviceType: "", issueDescription: "", preferredDate: "" });
      handleRemoveVideo();
      setTimeout(() => navigate("/"), 2000);
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Failed to submit" });
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="br-page">

      <nav className="br-nav">
        <Link to="/" className="br-nav-logo"><div className="br-logo-icon"><FiMonitor /></div><span>Lap<span className="br-accent">Store</span></span></Link>
        <motion.button className="br-back-btn" onClick={() => navigate("/")} whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}>
          <FiArrowLeft /> Back to Home
        </motion.button>
      </nav>


      <section className="br-hero">
        <div className="br-hero-orb br-orb-1" />
        <div className="br-hero-orb br-orb-2" />
        <motion.div className="br-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="br-hero-badge"><FiTool /> Expert Repair Service</span>
          <h1>Book a <span className="br-gradient-text">Repair</span></h1>
          <p>Get your laptop fixed by certified technicians. Fast, reliable, and affordable.</p>
        </motion.div>
      </section>


      <div className="br-steps">
        {["Personal Info", "Laptop Details", "Issue & Schedule"].map((label, i) => (
          <div key={i} className={`br-step ${activeStep > i ? "br-step-done" : ""} ${activeStep === i + 1 ? "br-step-active" : ""}`}>
            <div className="br-step-num">{activeStep > i + 1 ? <FiCheck /> : i + 1}</div>
            <span>{label}</span>
          </div>
        ))}
      </div>


      <section className="br-form-section">
        <motion.div className="br-form-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
          <form onSubmit={handleSubmit}>

            <div className="br-form-row">
              <div className="br-field">
                <label><FiUser className="br-field-icon" /> Full Name</label>
                <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required placeholder="Enter your full name" />
              </div>
              <div className="br-field">
                <label><FiMail className="br-field-icon" /> Email Address</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="Enter your email" />
              </div>
            </div>


            <div className="br-form-row">
              <div className="br-field">
                <label><FiMonitor className="br-field-icon" /> Laptop Model</label>
                <input type="text" name="laptopModel" value={formData.laptopModel} onChange={handleChange} required placeholder="e.g., Dell XPS 15, MacBook Pro" />
              </div>
              <div className="br-field">
                <label><FiTool className="br-field-icon" /> Service Type</label>
                <select name="serviceType" value={formData.serviceType} onChange={handleChange} required>
                  <option value="">Select Service Type</option>
                  {serviceTypes.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>


            {/* Describe the Issue — only visible when "Other" is selected */}
            <AnimatePresence>
              {isOther && (
                <motion.div className="br-field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }}>
                  <label><FiAlertCircle className="br-field-icon" /> Describe the Issue <span className="br-required">*</span></label>
                  <textarea name="issueDescription" value={formData.issueDescription} onChange={handleChange} required placeholder="Since you selected 'Other', please describe the exact problem with your laptop in detail..." rows="4" />
                </motion.div>
              )}
            </AnimatePresence>


            <div className="br-field">
              <label><FiVideo className="br-field-icon" /> Upload Issue Video {isOther ? <span className="br-required">*</span> : <span className="br-optional">(Optional)</span>}</label>
              <div className="br-video-upload">
                {!videoPreview ? (
                  <label className="br-upload-zone">
                    <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleVideoChange} hidden />
                    <FiUpload className="br-upload-icon" />
                    <span className="br-upload-text">{isOther ? 'Upload a video showing the issue (Required)' : 'Click to upload a video showing the issue'}</span>
                    <span className="br-upload-hint">MP4, WebM, MOV — Max 50MB</span>
                  </label>
                ) : (
                  <div className="br-video-preview">
                    <video controls src={videoPreview} />
                    <div className="br-video-info">
                      <span>{videoName}</span>
                      <motion.button type="button" className="br-remove-video" onClick={handleRemoveVideo} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <FiX /> Remove
                      </motion.button>
                    </div>
                  </div>
                )}
                {videoError && <span className="br-video-error">{videoError}</span>}
              </div>
            </div>


            <div className="br-field">
              <label><FiCalendar className="br-field-icon" /> Preferred Service Date</label>
              <input type="date" name="preferredDate" value={formData.preferredDate} onChange={handleChange} required min={new Date().toISOString().split('T')[0]} />
            </div>


            <AnimatePresence>
              {message.text && (
                <motion.div className={`br-msg br-msg-${message.type}`} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {message.type === "success" ? <FiCheck /> : <FiAlertCircle />} {message.text}
                </motion.div>
              )}
            </AnimatePresence>


            <motion.button type="submit" className="br-submit" disabled={isSubmitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              {isSubmitting ? (
                <><div className="br-spinner" /> Submitting...</>
              ) : (
                <>Submit Repair Request <FiChevronRight /></>
              )}
            </motion.button>
          </form>
        </motion.div>
      </section>
    </div>
  );
};

export default BookRepair;
