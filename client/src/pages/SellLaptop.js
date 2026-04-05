import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiMonitor, FiArrowLeft, FiDollarSign, FiUpload, FiX, FiCheck, FiImage, FiVideo, FiMapPin, FiCpu, FiChevronRight } from 'react-icons/fi';
import api from '../config/api';
import './SellLaptop.css';

const SellLaptop = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    brand: '', model: '', processor: '', ram: '', storage: '', age: '',
    condition: '', expectedPrice: '', description: '', address: '',
    city: '', state: '', pincode: '', phone: ''
  });
  const [images, setImages] = useState([]);
  const [video, setVideo] = useState(null);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [estimatedPrice, setEstimatedPrice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { alert('Please login to sell your laptop'); navigate('/login'); }
  }, [navigate]);

  useEffect(() => {
    const getEstimate = async () => {
      if (formData.ram && formData.storage && formData.age && formData.condition) {
        try {
          const res = await api.post('/sell-requests/estimate-price', {
            ram: formData.ram, storage: formData.storage, age: formData.age, condition: formData.condition
          });
          setEstimatedPrice(res.data);
        } catch (error) { console.error('Error fetching estimate:', error); }
      }
    };
    getEstimate();
  }, [formData.ram, formData.storage, formData.age, formData.condition]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (['brand', 'model', 'processor'].includes(e.target.name) && e.target.value) setActiveSection(Math.max(activeSection, 1));
    if (['condition', 'expectedPrice'].includes(e.target.name) && e.target.value) setActiveSection(Math.max(activeSection, 2));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 5) { alert('Maximum 5 images allowed'); return; }
    setImages([...images, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreviews(prev => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
    setActiveSection(Math.max(activeSection, 3));
  };

  const handleVideoChange = (e) => { setVideo(e.target.files[0]); };
  const removeImage = (index) => { setImages(images.filter((_, i) => i !== index)); setImagePreviews(imagePreviews.filter((_, i) => i !== index)); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    Object.keys(formData).forEach(key => data.append(key, formData[key]));
    images.forEach(img => data.append('images', img));
    if (video) data.append('video', video);
    try {
      await api.post('/sell-requests', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      alert('Sell request submitted successfully!');
      navigate('/my-sell-requests');
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting request');
    } finally { setLoading(false); }
  };

  const sections = ['Laptop Info', 'Condition & Price', 'Upload Media', 'Pickup Details'];

  return (
    <div className="slp-page">
      {/* NAV */}
      <nav className="slp-nav">
        <Link to="/" className="slp-nav-logo"><div className="slp-logo-icon"><FiMonitor /></div><span>Lap<span className="slp-accent">Store</span></span></Link>
        <motion.button className="slp-back-btn" onClick={() => navigate("/")} whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}>
          <FiArrowLeft /> Back to Home
        </motion.button>
      </nav>

      {/* HERO */}
      <section className="slp-hero">
        <div className="slp-hero-orb slp-orb-1" />
        <div className="slp-hero-orb slp-orb-2" />
        <motion.div className="slp-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="slp-hero-badge"><FiDollarSign /> Sell Your Laptop</span>
          <h1>Get the Best <span className="slp-gradient-text">Price</span></h1>
          <p>List your used laptop and receive competitive offers from verified buyers</p>
        </motion.div>
      </section>

      {/* STEPS */}
      <div className="slp-steps">
        {sections.map((label, i) => (
          <div key={i} className={`slp-step ${activeSection > i ? "slp-step-done" : ""} ${activeSection === i ? "slp-step-active" : ""}`}>
            <div className="slp-step-num">{activeSection > i ? <FiCheck /> : i + 1}</div>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* FORM */}
      <section className="slp-form-section">
        <motion.form className="slp-form-card" onSubmit={handleSubmit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>

          {/* Section 1: Laptop Info */}
          <div className="slp-section">
            <div className="slp-section-header"><FiCpu className="slp-section-icon" /> <h3>Laptop Information</h3></div>
            <div className="slp-grid-3">
              {[
                { name: 'brand', placeholder: 'Brand (e.g., HP, Dell)', required: true },
                { name: 'model', placeholder: 'Model', required: true },
                { name: 'processor', placeholder: 'Processor', required: true },
                { name: 'ram', placeholder: 'RAM (GB)', required: true },
                { name: 'storage', placeholder: 'Storage (GB)', required: true },
                { name: 'age', placeholder: 'Age (years)', required: true },
              ].map(f => (
                <div key={f.name} className="slp-field">
                  <input name={f.name} placeholder={f.placeholder} value={formData[f.name]} onChange={handleChange} required={f.required} />
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Condition & Price */}
          <div className="slp-section">
            <div className="slp-section-header"><FiDollarSign className="slp-section-icon" /> <h3>Condition & Price</h3></div>
            <div className="slp-field">
              <select name="condition" value={formData.condition} onChange={handleChange} required>
                <option value="">Select Condition</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Average">Average</option>
                <option value="Damaged">Damaged</option>
              </select>
            </div>

            <AnimatePresence>
              {estimatedPrice && (
                <motion.div className="slp-estimate" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <div className="slp-estimate-inner">
                    <span className="slp-estimate-label">AI Estimated Value</span>
                    <span className="slp-estimate-price">₹{estimatedPrice.min?.toLocaleString()} — ₹{estimatedPrice.max?.toLocaleString()}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="slp-field">
              <input type="number" name="expectedPrice" placeholder="Your Expected Price (₹)" value={formData.expectedPrice} onChange={handleChange} required />
            </div>
            <div className="slp-field">
              <textarea name="description" placeholder="Describe your laptop's condition, any issues, accessories included..." value={formData.description} onChange={handleChange} rows="3" required />
            </div>
          </div>

          {/* Section 3: Upload */}
          <div className="slp-section">
            <div className="slp-section-header"><FiUpload className="slp-section-icon" /> <h3>Upload Media</h3></div>
            <div className="slp-upload-row">
              <label className="slp-upload-zone">
                <input type="file" accept="image/*" multiple onChange={handleImageChange} hidden />
                <FiImage className="slp-uz-icon" />
                <span>Upload Images</span>
                <small>Max 5 photos</small>
              </label>
              <label className="slp-upload-zone">
                <input type="file" accept="video/*" onChange={handleVideoChange} hidden />
                <FiVideo className="slp-uz-icon" />
                <span>Upload Video</span>
                <small>Optional</small>
              </label>
            </div>

            {imagePreviews.length > 0 && (
              <div className="slp-previews">
                {imagePreviews.map((p, i) => (
                  <div key={i} className="slp-preview-item">
                    <img src={p} alt={`Preview ${i + 1}`} />
                    <button type="button" onClick={() => removeImage(i)}><FiX /></button>
                  </div>
                ))}
              </div>
            )}
            {video && <div className="slp-video-tag"><FiVideo /> {video.name}</div>}
          </div>

          {/* Section 4: Pickup */}
          <div className="slp-section">
            <div className="slp-section-header"><FiMapPin className="slp-section-icon" /> <h3>Pickup Details</h3></div>
            <div className="slp-field">
              <textarea name="address" placeholder="Pickup Address" value={formData.address} onChange={handleChange} rows="2" required />
            </div>
            <div className="slp-grid-2">
              {[
                { name: 'city', placeholder: 'City' },
                { name: 'state', placeholder: 'State' },
                { name: 'pincode', placeholder: 'Pincode' },
                { name: 'phone', placeholder: 'Phone Number' },
              ].map(f => (
                <div key={f.name} className="slp-field">
                  <input name={f.name} placeholder={f.placeholder} value={formData[f.name]} onChange={handleChange} required />
                </div>
              ))}
            </div>
          </div>

          {/* Submit */}
          <motion.button type="submit" className="slp-submit" disabled={loading} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            {loading ? <><div className="slp-spinner" /> Submitting...</> : <>Submit Sell Request <FiChevronRight /></>}
          </motion.button>
        </motion.form>
      </section>
    </div>
  );
};

export default SellLaptop;
