import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUser, FiMail, FiMapPin, FiCamera, FiSettings, FiCheck, FiChevronDown, FiSend, FiShield, FiArrowLeft } from 'react-icons/fi';
import api, { API_URL } from '../config/api';
import { useNavigate } from 'react-router-dom';
import './ProfileProgress.css';

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };

const ProfileProgress = () => {
  const [user, setUser] = useState(null);
  const [profileProgress, setProfileProgress] = useState(0);
  const [profileSections, setProfileSections] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState(null);

  const [formData, setFormData] = useState({
    name: '', dateOfBirth: '', gender: '', phone: '',
    street: '', city: '', state: '', pincode: '',
    serviceType: '', contactMethod: ''
  });

  const [showEmailOTP, setShowEmailOTP] = useState(false);
  const [showMobileOTP, setShowMobileOTP] = useState(false);
  const [emailOTP, setEmailOTP] = useState('');
  const [mobileOTP, setMobileOTP] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const navigate = useNavigate();

  const fetchProfile = React.useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }
      const res = await api.get('/users/profile');
      const userData = res.data.user;
      setUser(userData);
      setProfileProgress(userData.profileProgress || 0);
      setProfileSections(userData.profileSections || {});
      setFormData({
        name: userData.name || '', dateOfBirth: userData.dateOfBirth ? userData.dateOfBirth.split('T')[0] : '',
        gender: userData.gender || '', phone: userData.phone || userData.mobile || '',
        street: userData.address?.street || '', city: userData.address?.city || '',
        state: userData.address?.state || '', pincode: userData.address?.pincode || '',
        serviceType: userData.preferredServiceType || userData.preferences?.serviceType || '', contactMethod: userData.communicationPreference || userData.preferences?.contactMethod || ''
      });
      if (userData.profilePhoto) setPhotoPreview(API_URL + userData.profilePhoto);
      setLoading(false);
    } catch (err) {
      if (err.response?.status === 401) navigate('/login');
      else setError('Failed to load profile');
      setLoading(false);
    }
  }, [navigate]);

  const getAuthHeader = () => { const t = localStorage.getItem('token'); if (!t) { navigate('/login'); return null; } return true; };
  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) { if (file.size > 5 * 1024 * 1024) { setError('File size must be less than 5MB'); return; } setProfilePhotoFile(file); setPhotoPreview(URL.createObjectURL(file)); }
  };

  const uploadProfilePhoto = async () => {
    if (!profilePhotoFile) { setError('Please select a photo first'); return; }
    try {
      setUploadingPhoto(true); setError(''); setMessage('');
      if (!getAuthHeader()) return;
      const fd = new FormData(); fd.append('profilePhoto', profilePhotoFile);
      const res = await api.post('/users/upload-profile-photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage('Profile photo uploaded successfully!'); setProfileProgress(res.data.profileProgress); setProfileSections(res.data.profileSections); fetchProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to upload photo'); } finally { setUploadingPhoto(false); }
  };

  const saveBasicInfo = async () => {
    try { setError(''); setMessage(''); if (!getAuthHeader()) return;
      const res = await api.put('/users/profile', { name: formData.name, dateOfBirth: formData.dateOfBirth, gender: formData.gender, phone: formData.phone });
      setMessage('Basic information saved!'); setProfileProgress(res.data.profileProgress); setProfileSections(res.data.profileSections); fetchProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };

  const saveAddress = async () => {
    try { setError(''); setMessage(''); if (!getAuthHeader()) return;
      const res = await api.put('/users/profile', { address: { street: formData.street, city: formData.city, state: formData.state, pincode: formData.pincode } });
      setMessage('Address saved!'); setProfileProgress(res.data.profileProgress); setProfileSections(res.data.profileSections); fetchProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };



  const savePreferences = async () => {
    try { setError(''); setMessage(''); if (!getAuthHeader()) return;
      const res = await api.put('/users/profile', { preferredServiceType: formData.serviceType, communicationPreference: formData.contactMethod });
      setMessage('Preferences saved!'); setProfileProgress(res.data.profileProgress); setProfileSections(res.data.profileSections); fetchProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };

  const sendEmailOTP = async () => {
    try { setOtpLoading(true); setError(''); setMessage(''); if (!getAuthHeader()) return;
      await api.post('/users/send-email-otp'); setMessage('OTP sent to your email!'); setShowEmailOTP(true);
    } catch (err) { setError(err.response?.data?.message || 'Failed to send OTP'); } finally { setOtpLoading(false); }
  };
  const verifyEmailOTP = async () => {
    try { setOtpLoading(true); setError(''); setMessage(''); if (!getAuthHeader()) return;
      const res = await api.post('/users/verify-email', { otp: emailOTP }); setMessage('Email verified!'); setShowEmailOTP(false); setEmailOTP('');
      setProfileProgress(res.data.profileProgress); setProfileSections(res.data.profileSections); fetchProfile();
    } catch (err) { setError(err.response?.data?.message || 'Invalid OTP'); } finally { setOtpLoading(false); }
  };
  const sendMobileOTP = async () => {
    try { setOtpLoading(true); setError(''); setMessage(''); if (!getAuthHeader()) return;
      await api.post('/users/send-mobile-otp', { mobile: formData.phone }); setMessage('OTP sent to your mobile!'); setShowMobileOTP(true);
    } catch (err) { setError(err.response?.data?.message || 'Failed to send OTP'); } finally { setOtpLoading(false); }
  };
  const verifyMobileOTP = async () => {
    try { setOtpLoading(true); setError(''); setMessage(''); if (!getAuthHeader()) return;
      const res = await api.post('/users/verify-mobile', { otp: mobileOTP }); setMessage('Mobile verified!'); setShowMobileOTP(false); setMobileOTP('');
      setProfileProgress(res.data.profileProgress); setProfileSections(res.data.profileSections); fetchProfile();
    } catch (err) { setError(err.response?.data?.message || 'Invalid OTP'); } finally { setOtpLoading(false); }
  };

  const sections = [
    { key: 'basicInfo', title: 'Basic Information', weight: 30, completed: profileSections.basicInfo || false, description: 'Name, Date of Birth, Gender, Phone', icon: <FiUser />, color: '#6366f1' },
    { key: 'contactVerification', title: 'Contact Verification', weight: 20, completed: profileSections.contactVerification || false, description: 'Email and Mobile Verification', icon: <FiMail />, color: '#3b82f6' },
    { key: 'address', title: 'Address Information', weight: 20, completed: profileSections.address || false, description: 'Street, City, State, Pincode', icon: <FiMapPin />, color: '#10b981' },
    { key: 'profilePhoto', title: 'Profile Photo', weight: 15, completed: profileSections.profilePhoto || false, description: 'Upload your profile picture', icon: <FiCamera />, color: '#f59e0b' },
    { key: 'preferences', title: 'Preferences', weight: 15, completed: profileSections.preferences || false, description: 'Service Type, Contact Method', icon: <FiSettings />, color: '#f97316' },
  ];

  const completedCount = sections.filter(s => s.completed).length;

  if (loading) {
    return (<div className="pp-page"><div className="pp-loading"><div className="pp-spinner"></div><p>Loading profile...</p></div></div>);
  }

  return (
    <div className="pp-page">
      <div className="pp-container">
        {/* Header */}
        <motion.div className="pp-header" {...fadeUp}>
          <div className="pp-header-left">
            <motion.button className="pp-back-btn" onClick={() => navigate('/dashboard')} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <FiArrowLeft /> Dashboard
            </motion.button>
            <div>
              <h1 className="pp-title">Complete Your Profile</h1>
              <p className="pp-subtitle">Fill in your details to unlock all features</p>
            </div>
          </div>
          <div className="pp-header-badge">
            <FiShield className="pp-badge-icon" />
            <span>{completedCount}/{sections.length} Sections</span>
          </div>
        </motion.div>

        {/* Progress Ring & Bar */}
        <motion.div className="pp-progress-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="pp-progress-ring-wrap">
            <svg className="pp-progress-ring" viewBox="0 0 120 120">
              <circle className="pp-ring-bg" cx="60" cy="60" r="52" />
              <circle className="pp-ring-fill" cx="60" cy="60" r="52" style={{ strokeDashoffset: 326.7 - (326.7 * profileProgress / 100) }} />
            </svg>
            <div className="pp-ring-label">
              <span className="pp-ring-value">{profileProgress}%</span>
              <span className="pp-ring-text">Complete</span>
            </div>
          </div>
          <div className="pp-progress-info">
            <h2>{profileProgress === 100 ? '🎉 Profile Complete!' : 'Profile Completion'}</h2>
            <p>{profileProgress === 100 ? 'All sections are filled. Great job!' : `Complete ${sections.length - completedCount} more section${sections.length - completedCount !== 1 ? 's' : ''} to reach 100%`}</p>
            <div className="pp-bar-wrap">
              <div className="pp-bar-track">
                <motion.div className="pp-bar-fill" initial={{ width: 0 }} animate={{ width: `${profileProgress}%` }} transition={{ duration: 1, ease: 'easeOut' }} />
              </div>
              <span className="pp-bar-label">{profileProgress}%</span>
            </div>
            <div className="pp-section-dots">
              {sections.map((s, i) => (
                <motion.div key={s.key} className={`pp-dot ${s.completed ? 'done' : ''}`} title={s.title}
                  initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.08 }}
                  style={{ borderColor: s.color, background: s.completed ? s.color : 'transparent' }}
                />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Messages */}
        <AnimatePresence>
          {message && <motion.div className="pp-alert pp-alert-success" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><FiCheck /> {message}</motion.div>}
          {error && <motion.div className="pp-alert pp-alert-error" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>⚠️ {error}</motion.div>}
        </AnimatePresence>

        {/* Section Cards */}
        <div className="pp-sections">
          {sections.map((section, i) => (
            <motion.div key={section.key} className={`pp-section-card ${section.completed ? 'pp-completed' : ''} ${activeSection === section.key ? 'pp-active' : ''}`}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }}
            >
              <div className="pp-section-header" onClick={() => setActiveSection(activeSection === section.key ? null : section.key)}>
                <div className="pp-section-icon" style={{ background: `${section.color}12`, color: section.color }}>{section.icon}</div>
                <div className="pp-section-meta">
                  <h3>{section.title}</h3>
                  <p>{section.description}</p>
                </div>
                <div className="pp-section-right">
                  <span className="pp-weight-badge" style={{ background: `${section.color}12`, color: section.color }}>{section.weight}%</span>
                  {section.completed ? (
                    <span className="pp-status-done" style={{ color: section.color }}><FiCheck /> Done</span>
                  ) : (
                    <span className="pp-status-pending">Incomplete</span>
                  )}
                  <FiChevronDown className={`pp-chevron ${activeSection === section.key ? 'open' : ''}`} />
                </div>
              </div>

              <AnimatePresence>
                {activeSection === section.key && (
                  <motion.div className="pp-section-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                    <div className="pp-form-inner">

                      {/* Basic Info */}
                      {section.key === 'basicInfo' && (
                        <div className="pp-form-grid">
                          <div className="pp-field"><label>Full Name</label><input type="text" name="name" placeholder="Enter your full name" value={formData.name} onChange={handleInputChange} /></div>
                          <div className="pp-field"><label>Date of Birth</label><input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} /></div>
                          <div className="pp-field"><label>Gender</label>
                            <select name="gender" value={formData.gender} onChange={handleInputChange}><option value="">Select Gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer-not-to-say">Prefer not to say</option></select>
                          </div>
                          <div className="pp-field"><label>Phone Number</label><input type="tel" name="phone" placeholder="Enter phone number" value={formData.phone} onChange={handleInputChange} /></div>
                          <div className="pp-field pp-full">
                            <motion.button className="pp-save-btn" onClick={saveBasicInfo} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)` }}>
                              <FiCheck /> Save Basic Information
                            </motion.button>
                          </div>
                        </div>
                      )}

                      {/* Contact Verification */}
                      {section.key === 'contactVerification' && (
                        <div className="pp-verify-grid">
                          <div className="pp-verify-card">
                            <div className="pp-verify-header"><FiMail /> Email Verification</div>
                            {user?.emailVerified ? (
                              <div className="pp-verified-tag"><FiCheck /> Verified</div>
                            ) : showEmailOTP ? (
                              <div className="pp-otp-row">
                                <input type="text" placeholder="Enter OTP" value={emailOTP} onChange={(e) => setEmailOTP(e.target.value)} maxLength={6} />
                                <button onClick={verifyEmailOTP} disabled={otpLoading}>{otpLoading ? 'Verifying...' : 'Verify'}</button>
                                <button className="pp-otp-cancel" onClick={() => setShowEmailOTP(false)}>Cancel</button>
                              </div>
                            ) : (
                              <motion.button className="pp-otp-send" onClick={sendEmailOTP} disabled={otpLoading} whileHover={{ scale: 1.02 }}><FiSend /> {otpLoading ? 'Sending...' : 'Send Email OTP'}</motion.button>
                            )}
                          </div>
                          <div className="pp-verify-card">
                            <div className="pp-verify-header"><FiUser /> Mobile Verification</div>
                            {user?.mobileVerified ? (
                              <div className="pp-verified-tag"><FiCheck /> Verified</div>
                            ) : showMobileOTP ? (
                              <div className="pp-otp-row">
                                <input type="text" placeholder="Enter OTP" value={mobileOTP} onChange={(e) => setMobileOTP(e.target.value)} maxLength={6} />
                                <button onClick={verifyMobileOTP} disabled={otpLoading}>{otpLoading ? 'Verifying...' : 'Verify'}</button>
                                <button className="pp-otp-cancel" onClick={() => setShowMobileOTP(false)}>Cancel</button>
                              </div>
                            ) : (
                              <motion.button className="pp-otp-send" onClick={sendMobileOTP} disabled={otpLoading} whileHover={{ scale: 1.02 }}><FiSend /> {otpLoading ? 'Sending...' : 'Send Mobile OTP'}</motion.button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Address */}
                      {section.key === 'address' && (
                        <div className="pp-form-grid">
                          <div className="pp-field pp-full"><label>Street Address</label><input type="text" name="street" placeholder="Enter street address" value={formData.street} onChange={handleInputChange} /></div>
                          <div className="pp-field"><label>City</label><input type="text" name="city" placeholder="Enter city" value={formData.city} onChange={handleInputChange} /></div>
                          <div className="pp-field"><label>State</label><input type="text" name="state" placeholder="Enter state" value={formData.state} onChange={handleInputChange} /></div>
                          <div className="pp-field"><label>Pincode</label><input type="text" name="pincode" placeholder="Enter pincode" value={formData.pincode} onChange={handleInputChange} /></div>
                          <div className="pp-field pp-full">
                            <motion.button className="pp-save-btn" onClick={saveAddress} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)` }}>
                              <FiCheck /> Save Address
                            </motion.button>
                          </div>
                        </div>
                      )}

                      {/* Profile Photo */}
                      {section.key === 'profilePhoto' && (
                        <div className="pp-photo-area">
                          <div className="pp-photo-preview-wrap">
                            {photoPreview ? <img src={photoPreview} alt="Profile" className="pp-photo-img" /> : <div className="pp-photo-placeholder"><FiCamera /></div>}
                          </div>
                          <div className="pp-photo-controls">
                            <input type="file" accept="image/*" onChange={handlePhotoChange} id="pp-photo-upload" style={{ display: 'none' }} />
                            <label htmlFor="pp-photo-upload" className="pp-photo-choose"><FiCamera /> Choose Photo</label>
                            <motion.button className="pp-save-btn" onClick={uploadProfilePhoto} disabled={uploadingPhoto || !profilePhotoFile}
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                              style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)` }}>
                              {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                            </motion.button>
                          </div>
                        </div>
                      )}



                      {/* Preferences */}
                      {section.key === 'preferences' && (
                        <div className="pp-form-grid">
                          <div className="pp-field"><label>Preferred Service Type</label>
                            <select name="serviceType" value={formData.serviceType} onChange={handleInputChange}><option value="">Select Type</option><option value="in-store">In-Store</option><option value="home-service">Home Service</option><option value="both">Both</option></select>
                          </div>
                          <div className="pp-field"><label>Contact Method</label>
                            <select name="contactMethod" value={formData.contactMethod} onChange={handleInputChange}><option value="">Select Method</option><option value="email">Email</option><option value="sms">SMS</option><option value="phone">Phone Call</option><option value="whatsapp">WhatsApp</option></select>
                          </div>
                          <div className="pp-field pp-full">
                            <motion.button className="pp-save-btn" onClick={savePreferences} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)` }}>
                              <FiCheck /> Save Preferences
                            </motion.button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProfileProgress;
