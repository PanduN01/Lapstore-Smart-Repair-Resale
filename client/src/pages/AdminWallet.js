import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './AdminWallet.css';

const AdminWallet = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [note, setNote] = useState('');
  const [activeNote, setActiveNote] = useState(null);
  const navigate = useNavigate();

  useEffect(() => { fetchRequests(); }, []);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/admin/wallet/withdrawals');
      setRequests(res.data);
    } catch (err) {
      console.error('Error fetching withdrawals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async (walletId, action) => {
    if (!window.confirm(`${action === 'approve' ? 'Approve' : 'Reject'} this withdrawal?`)) return;
    setProcessing(walletId + action);
    try {
      await api.post(`/admin/wallet/${walletId}/process`, { action, note: note || undefined });
      alert(`Withdrawal ${action === 'approve' ? 'approved' : 'rejected'} successfully!`);
      setNote('');
      setActiveNote(null);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing withdrawal');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="admin-wallet-page">
      <div className="aw-header">
        <button className="back-btn" onClick={() => navigate('/admin/dashboard')}>← Back</button>
        <h1>💸 Withdrawal Requests</h1>
        <span className="count-badge">{requests.length} pending</span>
      </div>

      {loading ? (
        <p className="aw-loading">Loading...</p>
      ) : requests.length === 0 ? (
        <div className="aw-empty">
          <p>✅ No pending withdrawal requests</p>
        </div>
      ) : (
        <div className="aw-list">
          {requests.map((req) => (
            <div key={req.walletId} className="aw-card">
              <div className="aw-user">
                <div className="aw-avatar">{req.user?.name?.[0]?.toUpperCase() || '?'}</div>
                <div>
                  <p className="aw-name">{req.user?.name || 'Unknown'}</p>
                  <p className="aw-email">{req.user?.email}</p>
                  {req.user?.upiId && <p className="aw-payment-info">UPI: {req.user.upiId}</p>}
                  {req.user?.bankAccount && <p className="aw-payment-info">Bank: {req.user.bankAccount} | IFSC: {req.user.ifscCode}</p>}
                </div>
              </div>

              <div className="aw-amount">
                <span className="aw-amount-label">Requested Amount</span>
                <span className="aw-amount-value">₹{req.pendingAmount?.toLocaleString()}</span>
              </div>

              <div className="aw-requests">
                {req.requests.map((r, i) => (
                  <div key={i} className="aw-tx-detail">
                    <span>{r.description}</span>
                    <span className="aw-tx-date">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                ))}
              </div>

              {activeNote === req.walletId && (
                <input
                  className="aw-note-input"
                  placeholder="Add a note (optional)"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                />
              )}

              <div className="aw-actions">
                <button
                  className="approve-btn"
                  disabled={!!processing}
                  onClick={() => { setActiveNote(req.walletId); handleProcess(req.walletId, 'approve'); }}
                >
                  {processing === req.walletId + 'approve' ? 'Processing...' : '✅ Approve & Pay'}
                </button>
                <button
                  className="reject-btn"
                  disabled={!!processing}
                  onClick={() => {
                    setActiveNote(req.walletId);
                    const reason = window.prompt('Rejection reason (optional):') || '';
                    setNote(reason);
                    handleProcess(req.walletId, 'reject');
                  }}
                >
                  {processing === req.walletId + 'reject' ? 'Processing...' : '❌ Reject'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminWallet;
