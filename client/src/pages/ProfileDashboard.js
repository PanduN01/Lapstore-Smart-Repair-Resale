import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUser, FiMail, FiMapPin, FiCamera, FiTool, FiCreditCard,
  FiCheck, FiChevronDown, FiSend, FiShield, FiArrowLeft,
  FiLock, FiFileText, FiUpload, FiAward, FiDollarSign
} from 'react-icons/fi';
import api from '../config/api';
import './ProfileDashboard.css';

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };

const SPECIALIZATION_OPTIONS = [
  'Screen Repair', 'Motherboard Repair', 'Battery Replacement', 'Keyboard Repair',
  'Data Recovery', 'Software Installation', 'Virus Removal', 'Hardware Upgrade',
  'Hinge Repair', 'Charging Port Repair', 'Fan/Cooling Repair', 'OS Installation',
  'Network/WiFi Issues', 'Speaker/Audio Repair', 'Liquid Damage Repair'
];

const ProfileDashboard = () => {
  const [user, setUser] = useState(null);
  const [profileProgress, setProfileProgress] = useState(0);
  const [profileSections, setProfileSections] = useState({});
  const [pageLoading, setPageLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(null);
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showMobileOTP, setShowMobileOTP] = useState(false);
  const [showEmailOTP, setShowEmailOTP] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [emailOtpValue, setEmailOtpValue] = useState('');
  const [btnLoading, setBtnLoading] = useState({});
  const [isProfileVerified, setIsProfileVerified] = useState(false);
  const [verifyingProfile, setVerifyingProfile] = useState(false);

  // Professional form state
  const [profData, setProfData] = useState({ yearsOfExperience: '', specialization: [], resume: '' });
  const [selectedSpecs, setSelectedSpecs] = useState([]);

  // Bank form state
  const [bankData, setBankData] = useState({ bankAccount: '', ifscCode: '', upiId: '', panCard: '' });

  // Document upload state
  const [docFiles, setDocFiles] = useState(null);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  const navigate = useNavigate();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    try {
      const res = await api.get('/users/profile');
      const u = res.data.user;
      setUser(u);
      setProfileProgress(u.profileProgress || 0);
      setProfileSections(res.data.profileSections || {});
      setIsProfileVerified(u.isProfileVerified || false);
      initializeFormData(u);
    } catch (err) {
      if (err.response?.status === 401) { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/login'); }
      else setError('Failed to load profile.');
    } finally { setPageLoading(false); }
  };

  const initializeFormData = (u) => {
    setFormData({
      name: u.name || '', dateOfBirth: u.dateOfBirth ? u.dateOfBirth.split('T')[0] : '',
      gender: u.gender || '', phone: u.phone || u.mobile || '', mobile: u.mobile || '',
      street: u.address?.street || '', city: u.address?.city || '',
      state: u.address?.state || '', pincode: u.address?.pincode || '',
    });
    setProfData({
      yearsOfExperience: u.yearsOfExperience || '',
      specialization: u.specialization || [],
      resume: u.resume || ''
    });
    setSelectedSpecs(u.specialization || []);
    setBankData({
      bankAccount: u.bankAccount || '', ifscCode: u.ifscCode || '',
      upiId: u.upiId || '', panCard: u.panCard || ''
    });
    if (u.profilePhoto) {
      setPhotoPreview(u.profilePhoto.startsWith('http') ? u.profilePhoto : 'http://localhost:5000' + u.profilePhoto);
    }
  };

  const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) { if (file.size > 5 * 1024 * 1024) { setError('File size must be less than 5MB'); return; } setProfilePhotoFile(file); setPhotoPreview(URL.createObjectURL(file)); }
  };

  const uploadProfilePhoto = async () => {
    if (!profilePhotoFile) { setError('Please select a photo first'); return; }
    try {
      setUploadingPhoto(true); setError(''); setMessage('');
      const reader = new FileReader();
      reader.readAsDataURL(profilePhotoFile);
      reader.onload = async () => {
        try {
          const res = await api.post('/users/upload-profile-photo', { profilePhoto: reader.result });
          setMessage('Photo uploaded successfully!');
          if (res.data.profileProgress !== undefined) setProfileProgress(res.data.profileProgress);
          if (res.data.profileSections) setProfileSections(res.data.profileSections);
          if (res.data.user) { setUser(res.data.user); setPhotoPreview(res.data.user.profilePhoto); }
          setProfilePhotoFile(null); await loadProfile();
        } catch (err) { setError(err.response?.data?.message || 'Failed to upload'); }
        finally { setUploadingPhoto(false); }
      };
      reader.onerror = () => { setError('Failed to read file'); setUploadingPhoto(false); };
    } catch (err) { setError('Failed to upload photo'); setUploadingPhoto(false); }
  };

  // ─── SAVE PERSONAL INFO ───
  const savePersonalInfo = async () => {
    setError(''); setMessage('');
    try {
      const res = await api.put('/users/technician/personal', {
        name: formData.name, dateOfBirth: formData.dateOfBirth,
        gender: formData.gender, mobile: formData.mobile || formData.phone
      });
      setMessage('Personal info saved!');
      if (res.data.profileCompletion !== undefined) setProfileProgress(res.data.profileCompletion);
      if (res.data.profileSections) setProfileSections(res.data.profileSections);
      loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };

  // ─── SAVE ADDRESS ───
  const saveAddress = async () => {
    setError(''); setMessage('');
    try {
      const res = await api.put('/users/profile', {
        address: { street: formData.street, city: formData.city, state: formData.state, pincode: formData.pincode }
      });
      setMessage('Address saved!');
      if (res.data.profileProgress !== undefined) setProfileProgress(res.data.profileProgress);
      if (res.data.profileSections) setProfileSections(res.data.profileSections);
      loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };

  // ─── SAVE PROFESSIONAL DETAILS ───
  const saveProfessionalDetails = async () => {
    if (!profData.yearsOfExperience || selectedSpecs.length === 0) {
      setError('Please fill in experience and at least one specialization');
      return;
    }
    setError(''); setMessage('');
    try {
      const res = await api.put('/users/technician/professional', {
        yearsOfExperience: parseInt(profData.yearsOfExperience),
        specialization: selectedSpecs,
        resume: profData.resume
      });
      setMessage('Professional details saved!');
      if (res.data.profileCompletion !== undefined) setProfileProgress(res.data.profileCompletion);
      if (res.data.profileSections) setProfileSections(res.data.profileSections);
      loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };

  // ─── UPLOAD DOCUMENTS ───
  const uploadDocuments = async () => {
    if (!docFiles || docFiles.length === 0) { setError('Please select files first'); return; }
    setUploadingDocs(true); setError(''); setMessage('');
    try {
      const fd = new FormData();
      for (let i = 0; i < docFiles.length; i++) fd.append('documents', docFiles[i]);
      const res = await api.post('/users/technician/upload-documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage('Documents uploaded!');
      if (res.data.profileCompletion !== undefined) setProfileProgress(res.data.profileCompletion);
      if (res.data.profileSections) setProfileSections(res.data.profileSections);
      setDocFiles(null); loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to upload documents'); }
    finally { setUploadingDocs(false); }
  };

  // ─── SAVE BANK DETAILS ───
  const saveBankDetails = async () => {
    if (!bankData.bankAccount || !bankData.ifscCode) {
      setError('Bank account and IFSC code are required');
      return;
    }
    setError(''); setMessage('');
    try {
      const res = await api.put('/users/technician/bank', bankData);
      setMessage('Bank details saved!');
      if (res.data.profileCompletion !== undefined) setProfileProgress(res.data.profileCompletion);
      if (res.data.profileSections) setProfileSections(res.data.profileSections);
      loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save'); }
  };

  // ─── OTP HANDLERS ───
  const sendEmailOTP = async () => {
    try { setBtnLoading(p => ({ ...p, sendEmailOTP: true })); await api.post('/users/send-email-otp', {}); setMessage('OTP sent to your email!'); setShowEmailOTP(true);
    } catch (err) { setError(err.response?.data?.message || 'Failed'); } finally { setBtnLoading(p => ({ ...p, sendEmailOTP: false })); }
  };
  const verifyEmailOTP = async () => {
    if (!emailOtpValue) { setError('Enter the OTP'); return; }
    try { setBtnLoading(p => ({ ...p, verifyEmail: true })); const res = await api.post('/users/verify-email', { otp: emailOtpValue }); setMessage(res.data.message); setShowEmailOTP(false); setEmailOtpValue(''); loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Invalid OTP'); } finally { setBtnLoading(p => ({ ...p, verifyEmail: false })); }
  };
  const sendMobileOTP = async () => {
    if (!formData.mobile) { setError('Enter a mobile number first'); return; }
    try { setBtnLoading(p => ({ ...p, sendMobileOTP: true })); await api.post('/users/send-mobile-otp', { mobile: formData.mobile }); setMessage('OTP sent!'); setShowMobileOTP(true);
    } catch (err) { setError(err.response?.data?.message || 'Failed'); } finally { setBtnLoading(p => ({ ...p, sendMobileOTP: false })); }
  };
  const verifyMobileOTP = async () => {
    if (!otpValue) { setError('Enter the OTP'); return; }
    try { setBtnLoading(p => ({ ...p, verifyMobile: true })); const res = await api.post('/users/verify-mobile', { otp: otpValue }); setMessage(res.data.message); setShowMobileOTP(false); setOtpValue(''); loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Invalid OTP'); } finally { setBtnLoading(p => ({ ...p, verifyMobile: false })); }
  };

  const handleVerifyProfile = async () => {
    if (profileProgress < 100) { setError('Profile must be 100% complete'); return; }
    try { setVerifyingProfile(true); setError(''); setMessage('');
      const response = await api.post('/users/verify-profile', {}); setMessage(response.data.message); setIsProfileVerified(true); await loadProfile();
    } catch (err) { setError(err.response?.data?.message || 'Failed to verify'); } finally { setVerifyingProfile(false); }
  };

  const toggleSpec = (spec) => {
    setSelectedSpecs(prev => prev.includes(spec) ? prev.filter(s => s !== spec) : [...prev, spec]);
  };

  const sections = [
    { key: 'personal', name: 'Personal Information', weight: 25, icon: <FiUser />, color: '#6366f1',
      completed: profileSections.personal?.completed || profileSections.personal === true || false, description: 'Name, Date of Birth, Gender, Phone' },
    { key: 'contact', name: 'Contact Verification', weight: 25, icon: <FiMail />, color: '#3b82f6',
      completed: profileSections.contact?.completed || profileSections.contact === true || false, description: 'Email & Mobile Verification' },
    { key: 'professional', name: 'Professional Details', weight: 30, icon: <FiTool />, color: '#10b981',
      completed: profileSections.professional?.completed || profileSections.professional === true || false, description: 'Experience, Skills & Certifications' },
    { key: 'bank', name: 'Bank & Payment Details', weight: 20, icon: <FiCreditCard />, color: '#f59e0b',
      completed: profileSections.bank?.completed || profileSections.bank === true || false, description: 'Bank Account, UPI & PAN for payouts' },
  ];

  const completedCount = sections.filter(s => s.completed).length;
  const nextStep = sections.find(s => !s.completed) || null;

  if (pageLoading) return (<div className="pd-page"><div className="pd-loading"><div className="pd-spinner"></div><p>Loading profile...</p></div></div>);

  return (
    <div className="pd-page">
      <div className="pd-container">
        {/* Header */}
        <motion.div className="pd-header" {...fadeUp}>
          <div className="pd-header-left">
            <motion.button className="pd-back-btn" onClick={() => navigate('/dashboard')} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <FiArrowLeft /> Dashboard
            </motion.button>
            <div>
              <h1 className="pd-title">Technician Profile</h1>
              <p className="pd-subtitle">Complete your profile to start receiving repair requests</p>
            </div>
          </div>
          <div className="pd-header-badges">
            <div className="pd-badge"><FiShield /> {completedCount}/{sections.length}</div>
            {isProfileVerified && <div className="pd-badge pd-verified"><FiCheck /> Verified</div>}
          </div>
        </motion.div>

        {/* Progress Ring & Bar */}
        <motion.div className="pd-progress-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="pd-ring-wrap">
            <svg className="pd-ring" viewBox="0 0 120 120">
              <circle className="pd-ring-bg" cx="60" cy="60" r="52" />
              <circle className="pd-ring-fill" cx="60" cy="60" r="52" style={{ strokeDashoffset: 326.7 - (326.7 * profileProgress / 100) }} />
            </svg>
            <div className="pd-ring-label">
              <span className="pd-ring-value">{profileProgress}%</span>
              <span className="pd-ring-text">Complete</span>
            </div>
          </div>
          <div className="pd-progress-info">
            <h2>{profileProgress === 100 ? '🎉 Profile Complete!' : 'Profile Completion'}</h2>
            <p>{profileProgress === 100 ? 'Your technician profile is fully complete.' : `Complete ${sections.length - completedCount} more section${sections.length - completedCount !== 1 ? 's' : ''} to reach 100%`}</p>
            <div className="pd-bar-wrap">
              <div className="pd-bar-track">
                <motion.div className="pd-bar-fill" initial={{ width: 0 }} animate={{ width: `${profileProgress}%` }} transition={{ duration: 1, ease: 'easeOut' }} />
              </div>
              <span className="pd-bar-label">{profileProgress}%</span>
            </div>
            <div className="pd-dots">
              {sections.map((s, i) => (
                <motion.div key={s.key} className={`pd-dot ${s.completed ? 'done' : ''}`} title={s.name}
                  initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.1 }}
                  style={{ borderColor: s.color, background: s.completed ? s.color : 'transparent' }}
                />
              ))}
            </div>
            {profileProgress === 100 && !isProfileVerified && (
              <motion.button className="pd-verify-btn" onClick={handleVerifyProfile} disabled={verifyingProfile}
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <FiShield /> {verifyingProfile ? 'Verifying...' : 'Verify Profile'}
              </motion.button>
            )}
          </div>
        </motion.div>

        {/* Next Step */}
        {nextStep && profileProgress < 100 && (
          <motion.div className="pd-nextstep" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="pd-nextstep-icon" style={{ background: `${nextStep.color}12`, color: nextStep.color }}>{nextStep.icon}</div>
            <div className="pd-nextstep-info">
              <span className="pd-nextstep-label">Next Step</span>
              <span className="pd-nextstep-name">{nextStep.name} (+{nextStep.weight}%)</span>
            </div>
            <motion.button className="pd-nextstep-btn" onClick={() => setActiveSection(nextStep.key)} whileHover={{ scale: 1.03 }}>
              Complete Now →
            </motion.button>
          </motion.div>
        )}

        {/* Alerts */}
        <AnimatePresence>
          {message && <motion.div className="pd-alert pd-alert-success" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><FiCheck /> {message}</motion.div>}
          {error && <motion.div className="pd-alert pd-alert-error" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>⚠️ {error}</motion.div>}
        </AnimatePresence>

        {/* Section Cards (clickable overview) */}
        <div className="pd-sections">
          {sections.map((section, i) => (
            <motion.div key={section.key} className={`pd-card ${section.completed ? 'pd-done' : ''} ${activeSection === section.key ? 'pd-open' : ''}`}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
              <div className="pd-card-header" onClick={() => setActiveSection(activeSection === section.key ? null : section.key)}>
                <div className="pd-card-icon" style={{ background: `${section.color}12`, color: section.color }}>{section.icon}</div>
                <div className="pd-card-meta">
                  <h3>{section.name}</h3>
                  <p>{section.description}</p>
                </div>
                <div className="pd-card-right">
                  <span className="pd-weight" style={{ background: `${section.color}12`, color: section.color }}>{section.weight}%</span>
                  {section.completed ? <span className="pd-done-tag" style={{ color: section.color }}><FiCheck /> Done</span> : <span className="pd-pending-tag">Incomplete</span>}
                  <FiChevronDown className={`pd-chev ${activeSection === section.key ? 'open' : ''}`} />
                </div>
              </div>

              <AnimatePresence>
                {activeSection === section.key && (
                  <motion.div className="pd-card-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                    <div className="pd-card-inner">

                      {/* ══════ PERSONAL INFO ══════ */}
                      {section.key === 'personal' && (
                        <>
                          <div className="pd-form-grid">
                            <div className="pd-field"><label>Full Name *</label><input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="Enter your full name" /></div>
                            <div className="pd-field"><label>Date of Birth *</label><input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} /></div>
                            <div className="pd-field"><label>Gender *</label><select name="gender" value={formData.gender} onChange={handleInputChange}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer-not-to-say">Prefer not to say</option></select></div>
                            <div className="pd-field"><label>Mobile Number *</label><input type="tel" name="mobile" value={formData.mobile} onChange={handleInputChange} placeholder="Enter mobile number" /></div>
                          </div>
                          {/* Photo */}
                          <div className="pd-photo-area" style={{ marginTop: 18 }}>
                            <div className="pd-photo-wrap">{photoPreview ? <img src={photoPreview} alt="Profile" /> : <div className="pd-photo-empty"><FiCamera /></div>}</div>
                            <div className="pd-photo-controls">
                              <input type="file" accept="image/*" onChange={handlePhotoChange} id="pd-photo-upload" style={{ display: 'none' }} />
                              <label htmlFor="pd-photo-upload" className="pd-photo-choose"><FiCamera /> Choose Photo</label>
                              {profilePhotoFile && <motion.button type="button" className="pd-upload-btn" onClick={uploadProfilePhoto} disabled={uploadingPhoto} whileHover={{ scale: 1.02 }}>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</motion.button>}
                            </div>
                          </div>
                          <motion.button type="button" className="pd-save-btn" onClick={savePersonalInfo} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)`, marginTop: 16 }}>
                            <FiCheck /> Save Personal Info
                          </motion.button>
                        </>
                      )}

                      {/* ══════ CONTACT VERIFICATION ══════ */}
                      {section.key === 'contact' && (
                        <div className="pd-verify-grid">
                          <div className="pd-verify-item">
                            <div className="pd-verify-label"><FiMail /> Email Verification</div>
                            {!user?.emailVerified ? (
                              showEmailOTP ? (
                                <div className="pd-otp-row"><input type="text" placeholder="Enter OTP" value={emailOtpValue} onChange={(e) => setEmailOtpValue(e.target.value)} maxLength={6} /><button type="button" onClick={verifyEmailOTP} disabled={btnLoading.verifyEmail}>{btnLoading.verifyEmail ? '...' : 'Verify'}</button><button type="button" className="pd-otp-cancel" onClick={() => { setShowEmailOTP(false); setEmailOtpValue(''); }}>Cancel</button></div>
                              ) : (<motion.button type="button" className="pd-otp-send" onClick={sendEmailOTP} disabled={btnLoading.sendEmailOTP} whileHover={{ scale: 1.02 }}><FiSend /> {btnLoading.sendEmailOTP ? 'Sending...' : 'Send OTP'}</motion.button>)
                            ) : (<div className="pd-verified-badge"><FiCheck /> Verified</div>)}
                          </div>
                          <div className="pd-verify-item">
                            <div className="pd-verify-label"><FiUser /> Mobile Verification</div>
                            {!user?.mobileVerified ? (
                              showMobileOTP ? (
                                <div className="pd-otp-row"><input type="text" placeholder="Enter OTP" value={otpValue} onChange={(e) => setOtpValue(e.target.value)} maxLength={6} /><button type="button" onClick={verifyMobileOTP} disabled={btnLoading.verifyMobile}>{btnLoading.verifyMobile ? '...' : 'Verify'}</button><button type="button" className="pd-otp-cancel" onClick={() => { setShowMobileOTP(false); setOtpValue(''); }}>Cancel</button></div>
                              ) : (<motion.button type="button" className="pd-otp-send" onClick={sendMobileOTP} disabled={btnLoading.sendMobileOTP} whileHover={{ scale: 1.02 }}><FiSend /> {btnLoading.sendMobileOTP ? 'Sending...' : 'Send OTP'}</motion.button>)
                            ) : (<div className="pd-verified-badge"><FiCheck /> Verified</div>)}
                          </div>
                        </div>
                      )}

                      {/* ══════ PROFESSIONAL DETAILS ══════ */}
                      {section.key === 'professional' && (
                        <>
                          <div className="pd-form-grid">
                            <div className="pd-field"><label>Years of Experience *</label><input type="number" min="0" max="50" value={profData.yearsOfExperience} onChange={(e) => setProfData({ ...profData, yearsOfExperience: e.target.value })} placeholder="e.g. 3" /></div>
                            <div className="pd-field"><label>Resume / Portfolio Link</label><input type="text" value={profData.resume} onChange={(e) => setProfData({ ...profData, resume: e.target.value })} placeholder="https://linkedin.com/in/you" /></div>
                          </div>

                          <div className="pd-spec-section">
                            <label className="pd-spec-label"><FiAward /> Specializations * <span className="pd-spec-count">{selectedSpecs.length} selected</span></label>
                            <p className="pd-spec-hint">Select the repair services you can provide</p>
                            <div className="pd-spec-grid">
                              {SPECIALIZATION_OPTIONS.map(spec => (
                                <motion.button key={spec} type="button"
                                  className={`pd-spec-chip ${selectedSpecs.includes(spec) ? 'active' : ''}`}
                                  onClick={() => toggleSpec(spec)}
                                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                >
                                  {selectedSpecs.includes(spec) && <FiCheck />} {spec}
                                </motion.button>
                              ))}
                            </div>
                          </div>

                          {/* Document Upload */}
                          <div className="pd-doc-section">
                            <label className="pd-doc-label"><FiFileText /> Certificates / Documents</label>
                            <p className="pd-doc-hint">Upload your certifications, ID proof, or qualification documents (max 5 files)</p>
                            {user?.documents && user.documents.length > 0 && (
                              <div className="pd-doc-list">
                                {user.documents.map((doc, i) => (
                                  <span key={i} className="pd-doc-tag"><FiFileText /> Document {i + 1}</span>
                                ))}
                              </div>
                            )}
                            <div className="pd-doc-upload-row">
                              <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setDocFiles(e.target.files)} id="pd-doc-upload" style={{ display: 'none' }} />
                              <label htmlFor="pd-doc-upload" className="pd-photo-choose"><FiUpload /> Choose Files</label>
                              {docFiles && <span className="pd-doc-count">{docFiles.length} file(s) selected</span>}
                              {docFiles && <motion.button type="button" className="pd-upload-btn" onClick={uploadDocuments} disabled={uploadingDocs} whileHover={{ scale: 1.02 }}>{uploadingDocs ? 'Uploading...' : 'Upload'}</motion.button>}
                            </div>
                          </div>

                          <motion.button type="button" className="pd-save-btn" onClick={saveProfessionalDetails} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)`, marginTop: 16 }}>
                            <FiCheck /> Save Professional Details
                          </motion.button>
                        </>
                      )}

                      {/* ══════ BANK & PAYMENT DETAILS ══════ */}
                      {section.key === 'bank' && (
                        <>
                          <div className="pd-form-grid">
                            <div className="pd-field"><label>Bank Account Number *</label><input type="text" value={bankData.bankAccount} onChange={(e) => setBankData({ ...bankData, bankAccount: e.target.value })} placeholder="Enter account number" /></div>
                            <div className="pd-field"><label>IFSC Code *</label><input type="text" value={bankData.ifscCode} onChange={(e) => setBankData({ ...bankData, ifscCode: e.target.value.toUpperCase() })} placeholder="e.g. SBIN0001234" /></div>
                            <div className="pd-field"><label>UPI ID</label><input type="text" value={bankData.upiId} onChange={(e) => setBankData({ ...bankData, upiId: e.target.value })} placeholder="e.g. name@upi" /></div>
                            <div className="pd-field"><label>PAN Card Number</label><input type="text" value={bankData.panCard} onChange={(e) => setBankData({ ...bankData, panCard: e.target.value.toUpperCase() })} placeholder="e.g. ABCDE1234F" maxLength={10} /></div>
                          </div>
                          <div className="pd-bank-note">
                            <FiDollarSign /> Your repair earnings will be paid out to this bank account after admin approval.
                          </div>
                          <motion.button type="button" className="pd-save-btn" onClick={saveBankDetails} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: `linear-gradient(135deg, ${section.color}, ${section.color}cc)`, marginTop: 16 }}>
                            <FiCheck /> Save Bank Details
                          </motion.button>
                        </>
                      )}

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        {/* Address Section (standalone below cards) */}
        <motion.div className="pd-form-card" {...fadeUp}>
          <h2 className="pd-form-title"><FiMapPin /> Service Area / Address</h2>
          <div className="pd-form-grid">
            <div className="pd-field pd-full"><label>Street Address *</label><input type="text" name="street" value={formData.street} onChange={handleInputChange} placeholder="Enter street address" /></div>
            <div className="pd-field"><label>City *</label><input type="text" name="city" value={formData.city} onChange={handleInputChange} placeholder="Enter city" /></div>
            <div className="pd-field"><label>State *</label><input type="text" name="state" value={formData.state} onChange={handleInputChange} placeholder="Enter state" /></div>
            <div className="pd-field"><label>Pincode *</label><input type="text" name="pincode" value={formData.pincode} onChange={handleInputChange} placeholder="Enter pincode" /></div>
          </div>
          <motion.button type="button" className="pd-save-btn" onClick={saveAddress} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ background: 'linear-gradient(135deg, #10b981, #10b981cc)', marginTop: 16 }}>
            <FiCheck /> Save Address
          </motion.button>
        </motion.div>

        {/* Account Security */}
        <motion.div className="pd-form-card" {...fadeUp}>
          <h2 className="pd-form-title"><FiLock /> Account Security</h2>
          <div className="pd-security"><p><FiCheck /> Your account is secured with a password</p><button type="button" className="pd-change-pw" onClick={() => navigate('/change-password')}><FiLock /> Change Password</button></div>
        </motion.div>
      </div>
    </div>
  );
};

export default ProfileDashboard;
