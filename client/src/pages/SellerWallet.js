import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import './SellerWallet.css';

const SellerWallet = () => {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', upiId: '', bankAccount: '', ifscCode: '', method: 'upi' });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      const res = await api.get('/wallet/balance');
      setWallet(res.data);
    } catch (err) {
      console.error('Error fetching wallet:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    if (!withdrawForm.amount || withdrawForm.amount <= 0) return alert('Enter a valid amount');
    if (withdrawForm.amount > wallet.balance) return alert('Amount exceeds available balance');
    if (withdrawForm.method === 'upi' && !withdrawForm.upiId) return alert('Enter UPI ID');
    if (withdrawForm.method === 'bank' && (!withdrawForm.bankAccount || !withdrawForm.ifscCode)) return alert('Enter bank details');

    setSubmitting(true);
    try {
      const payload = { amount: Number(withdrawForm.amount) };
      if (withdrawForm.method === 'upi') payload.upiId = withdrawForm.upiId;
      else { payload.bankAccount = withdrawForm.bankAccount; payload.ifscCode = withdrawForm.ifscCode; }

      await api.post('/wallet/withdraw', payload);
      alert('Withdrawal request submitted! Admin will process within 24-48 hours.');
      setShowWithdrawModal(false);
      fetchWallet();
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting withdrawal');
    } finally {
      setSubmitting(false);
    }
  };

  const txIcon = (type) => ({ credit: '💰', debit: '💸', withdrawal_request: '⏳', withdrawal_processed: '✅' }[type] || '📋');
  const txColor = (type) => ({ credit: '#16a34a', withdrawal_request: '#d97706', withdrawal_processed: '#3b82f6' }[type] || '#6b7280');

  if (loading) return <div className="wallet-loading">Loading wallet...</div>;

  return (
    <div className="wallet-page">
      <div className="wallet-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>← Back</button>
        <h1>💰 My Wallet</h1>
      </div>

      {/* Balance Cards */}
      <div className="wallet-stats">
        <div className="stat-card balance">
          <span className="stat-label">Available Balance</span>
          <span className="stat-value">₹{(wallet?.balance || 0).toLocaleString()}</span>
        </div>
        <div className="stat-card earned">
          <span className="stat-label">Total Earned</span>
          <span className="stat-value">₹{(wallet?.totalEarned || 0).toLocaleString()}</span>
        </div>
        <div className="stat-card withdrawn">
          <span className="stat-label">Total Withdrawn</span>
          <span className="stat-value">₹{(wallet?.totalWithdrawn || 0).toLocaleString()}</span>
        </div>
        {wallet?.pendingWithdrawal > 0 && (
          <div className="stat-card pending">
            <span className="stat-label">Pending Withdrawal</span>
            <span className="stat-value">₹{wallet.pendingWithdrawal.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Withdraw Button */}
      <div className="wallet-actions">
        <button
          className="withdraw-btn"
          onClick={() => setShowWithdrawModal(true)}
          disabled={!wallet?.balance || wallet.balance <= 0 || wallet.pendingWithdrawal > 0}
        >
          {wallet?.pendingWithdrawal > 0 ? '⏳ Withdrawal Pending' : '💸 Request Withdrawal'}
        </button>
        {wallet?.pendingWithdrawal > 0 && <p className="pending-note">You have a pending withdrawal of ₹{wallet.pendingWithdrawal.toLocaleString()}. Wait for admin to process it.</p>}
      </div>

      {/* Transaction History */}
      <div className="transactions-section">
        <h2>Transaction History</h2>
        {!wallet?.transactions?.length ? (
          <p className="no-tx">No transactions yet. Sell a laptop to start earning!</p>
        ) : (
          <div className="tx-list">
            {[...wallet.transactions].reverse().map((tx, i) => (
              <div key={i} className={`tx-item ${tx.type}`}>
                <span className="tx-icon">{txIcon(tx.type)}</span>
                <div className="tx-details">
                  <span className="tx-desc">{tx.description}</span>
                  <span className="tx-date">{new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="tx-right">
                  <span className="tx-amount" style={{ color: txColor(tx.type) }}>
                    {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                  </span>
                  {tx.status === 'pending' && <span className="tx-status pending">Pending</span>}
                  {tx.status === 'rejected' && <span className="tx-status rejected">Rejected</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div className="modal-overlay" onClick={() => setShowWithdrawModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h2>💸 Request Withdrawal</h2>
            <p className="modal-balance">Available: <strong>₹{wallet.balance.toLocaleString()}</strong></p>
            <form onSubmit={handleWithdraw}>
              <input
                type="number"
                placeholder="Amount (₹)"
                value={withdrawForm.amount}
                onChange={e => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                max={wallet.balance}
                min={1}
                required
              />
              <div className="method-toggle">
                <button type="button" className={withdrawForm.method === 'upi' ? 'active' : ''} onClick={() => setWithdrawForm({ ...withdrawForm, method: 'upi' })}>UPI</button>
                <button type="button" className={withdrawForm.method === 'bank' ? 'active' : ''} onClick={() => setWithdrawForm({ ...withdrawForm, method: 'bank' })}>Bank Transfer</button>
              </div>
              {withdrawForm.method === 'upi' ? (
                <input type="text" placeholder="UPI ID (e.g. name@upi)" value={withdrawForm.upiId} onChange={e => setWithdrawForm({ ...withdrawForm, upiId: e.target.value })} />
              ) : (
                <>
                  <input type="text" placeholder="Bank Account Number" value={withdrawForm.bankAccount} onChange={e => setWithdrawForm({ ...withdrawForm, bankAccount: e.target.value })} />
                  <input type="text" placeholder="IFSC Code" value={withdrawForm.ifscCode} onChange={e => setWithdrawForm({ ...withdrawForm, ifscCode: e.target.value })} />
                </>
              )}
              <div className="modal-actions">
                <button type="submit" className="submit-btn" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Request'}</button>
                <button type="button" className="cancel-btn" onClick={() => setShowWithdrawModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SellerWallet;
