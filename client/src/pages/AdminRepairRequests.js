import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiTool, FiUser, FiMail, FiMonitor, FiCalendar, FiAlertCircle, FiUserCheck, FiX, FiSend, FiRefreshCw, FiClock } from 'react-icons/fi';
import api from '../config/api';
import './AdminRepairRequests.css';

const AdminRepairRequests = () => {
  const [repairs, setRepairs] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedTech, setSelectedTech] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [repairsRes, techsRes] = await Promise.all([
        api.get('/repair-workflow/admin/pending-repairs'),
        api.get('/repair-workflow/admin/approved-technicians')
      ]);
      setRepairs(repairsRes.data);
      setTechnicians(techsRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleAssign = async () => {
    if (!selectedTech) { alert('Please select a technician'); return; }
    setProcessing(true);
    try {
      const res = await api.post('/repair-workflow/admin/assign-technician', {
        repairId: assignModal._id,
        technicianId: selectedTech
      });
      alert(res.data.message);
      setAssignModal(null);
      setSelectedTech('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign technician');
    } finally { setProcessing(false); }
  };

  const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35 } };

  if (loading) {
    return (
      <div className="arr-page">
        <div className="arr-loading"><div className="spinner"></div><p>Loading repair requests...</p></div>
      </div>
    );
  }

  return (
    <div className="arr-page">
      <div className="arr-header">
        <div className="arr-header-left">
          <FiTool className="arr-header-icon" />
          <div>
            <h2>Repair Requests</h2>
            <p className="arr-subtitle">{repairs.length} pending request{repairs.length !== 1 ? 's' : ''} awaiting technician assignment</p>
          </div>
        </div>
        <motion.button className="arr-refresh-btn" onClick={fetchData} whileHover={{ rotate: 180 }} whileTap={{ scale: 0.9 }}>
          <FiRefreshCw />
        </motion.button>
      </div>

      {repairs.length === 0 ? (
        <motion.div className="arr-empty" {...fadeUp}>
          <div className="arr-empty-icon">🔧</div>
          <h3>No Pending Repair Requests</h3>
          <p>All repair requests have been assigned. New requests from customers will appear here.</p>
        </motion.div>
      ) : (
        <div className="arr-grid">
          {repairs.map((repair, i) => (
            <motion.div key={repair._id} className="arr-card"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <div className="arr-card-accent"></div>
              <div className="arr-card-header">
                <span className="arr-service-badge">{repair.serviceType}</span>
                <span className="arr-time"><FiClock /> {new Date(repair.createdAt).toLocaleDateString()} {new Date(repair.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>

              <div className="arr-card-body">
                <div className="arr-info-row"><FiMonitor className="arr-icon" /><span><strong>Laptop:</strong> {repair.laptopModel}</span></div>
                <div className="arr-info-row"><FiUser className="arr-icon" /><span><strong>Customer:</strong> {repair.fullName}</span></div>
                <div className="arr-info-row"><FiMail className="arr-icon" /><span><strong>Email:</strong> {repair.email}</span></div>
                <div className="arr-info-row"><FiCalendar className="arr-icon" /><span><strong>Preferred:</strong> {new Date(repair.preferredDate).toLocaleDateString()}</span></div>
                {repair.issueDescription && (
                  <div className="arr-info-row"><FiAlertCircle className="arr-icon" /><span><strong>Issue:</strong> {repair.issueDescription.substring(0, 100)}{repair.issueDescription.length > 100 ? '...' : ''}</span></div>
                )}
              </div>

              <div className="arr-card-actions">
                <motion.button className="arr-assign-btn"
                  onClick={() => { setAssignModal(repair); setSelectedTech(''); }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  <FiUserCheck /> Assign Technician
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* ═══ ASSIGN TECHNICIAN MODAL ═══ */}
      <AnimatePresence>
        {assignModal && (
          <motion.div className="arr-modal-overlay" onClick={() => setAssignModal(null)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div className="arr-modal" onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <button className="arr-modal-close" onClick={() => setAssignModal(null)}><FiX /></button>
              <div className="arr-modal-header">
                <div className="arr-modal-icon"><FiUserCheck /></div>
                <h3>Assign Technician</h3>
                <p>Select a technician for <strong>{assignModal.serviceType}</strong> — {assignModal.laptopModel}</p>
              </div>

              <div className="arr-repair-summary">
                <div className="arr-summary-row"><strong>Customer:</strong> {assignModal.fullName}</div>
                <div className="arr-summary-row"><strong>Service:</strong> {assignModal.serviceType}</div>
                <div className="arr-summary-row"><strong>Laptop:</strong> {assignModal.laptopModel}</div>
              </div>

              <div className="arr-tech-select">
                <label>Select Technician</label>
                {technicians.length === 0 ? (
                  <p className="arr-no-techs">No approved technicians available</p>
                ) : (
                  <div className="arr-tech-list">
                    {technicians.map(tech => (
                      <motion.div key={tech._id}
                        className={`arr-tech-option ${selectedTech === tech._id ? 'selected' : ''}`}
                        onClick={() => setSelectedTech(tech._id)}
                        whileHover={{ scale: 1.01 }}
                      >
                        <div className="arr-tech-avatar"><FiUser /></div>
                        <div className="arr-tech-info">
                          <span className="arr-tech-name">{tech.name}</span>
                          <span className="arr-tech-email">{tech.email}</span>
                          {tech.skills && <span className="arr-tech-skills">Skills: {Array.isArray(tech.skills) ? tech.skills.join(', ') : tech.skills}</span>}
                        </div>
                        <div className="arr-tech-meta">
                          <span className="arr-tech-load" data-load={tech.activeRepairs > 3 ? 'high' : tech.activeRepairs > 1 ? 'medium' : 'low'}>
                            {tech.activeRepairs} active
                          </span>
                          {tech.experience > 0 && <span className="arr-tech-exp">{tech.experience} yrs</span>}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              <div className="arr-modal-actions">
                <motion.button className="arr-confirm-btn"
                  onClick={handleAssign}
                  disabled={processing || !selectedTech}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >
                  {processing ? 'Assigning...' : <><FiSend /> Assign Technician</>}
                </motion.button>
                <motion.button className="arr-cancel-btn" onClick={() => setAssignModal(null)}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                >Cancel</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminRepairRequests;
