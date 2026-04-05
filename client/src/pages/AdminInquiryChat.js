import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../config/api';
import './AdminInquiryChat.css';

const AdminInquiryChat = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [inquiry, setInquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [adminNotes, setAdminNotes] = useState([]);
  const [showNotes, setShowNotes] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [disableReason, setDisableReason] = useState('');
  const [disabling, setDisabling] = useState(false);
  const bottomRef = useRef(null);
  const pollingRef = useRef(null);
  const lastMsgCountRef = useRef(0);

  const fetchInquiry = useCallback(async (isPolling = false) => {
    try {
      const res = await api.get(`/marketplace/inquiries/${id}`);
      const data = res.data;
      if (isPolling && data.messages?.length === lastMsgCountRef.current) return;
      lastMsgCountRef.current = data.messages?.length || 0;
      setInquiry(data);
      if (data.adminNotes) setAdminNotes(data.adminNotes);
    } catch (err) {
      if (!isPolling) console.error('Fetch error:', err);
    } finally {
      if (!isPolling) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchInquiry(false);
    pollingRef.current = setInterval(() => fetchInquiry(true), 3000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [id, fetchInquiry]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [inquiry?.messages?.length]);

  const sendAdminReply = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const res = await api.post(`/marketplace/admin/inquiries/${id}/reply`, { message: message.trim() });
      setInquiry(res.data.inquiry);
      lastMsgCountRef.current = res.data.inquiry.messages?.length || 0;
      setMessage('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send');
    } finally { setSending(false); }
  };

  const addNote = async () => {
    if (!note.trim()) return;
    setAddingNote(true);
    try {
      const res = await api.post(`/marketplace/admin/inquiries/${id}/note`, { note: note.trim() });
      setAdminNotes(res.data.adminNotes);
      setNote('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add note');
    } finally { setAddingNote(false); }
  };

  const handleDisable = async () => {
    if (!disableReason.trim()) return;
    setDisabling(true);
    try {
      await api.post(`/marketplace/admin/inquiries/${id}/disable`, { reason: disableReason.trim() });
      setShowDisableModal(false);
      setDisableReason('');
      fetchInquiry(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to disable');
    } finally { setDisabling(false); }
  };

  const isDisabled = inquiry?.disabledByAdmin?.disabled;

  if (loading) return <div className="aic-loading"><div className="aic-spinner" /><p>Loading conversation...</p></div>;
  if (!inquiry) return <div className="aic-loading"><p>Inquiry not found.</p></div>;

  const laptop = inquiry.laptop;
  const laptopImage = laptop?.images?.[0] || laptop?.imageUrl;

  return (
    <div className="aic-page">
      {/* Header */}
      <div className="aic-header">
        <button className="aic-back" onClick={() => navigate('/admin/dashboard')}>← Admin Panel</button>
        <div className="aic-header-info">
          <span className="aic-header-title">🛡️ Monitoring: {laptop?.brand} {laptop?.model}</span>
          <span className={`aic-status aic-status-${inquiry.status}`}>{inquiry.status?.replace('_', ' ')}</span>
        </div>
        <span className="aic-header-price">₹{laptop?.price?.toLocaleString()}</span>
      </div>

      <div className="aic-layout">
        {/* Main chat area */}
        <div className="aic-chat-area">
          {/* Parties info */}
          <div className="aic-parties-bar">
            <div className="aic-party-info">
              <span className="aic-party-badge buyer">Buyer</span>
              <strong>{inquiry.buyer?.name || 'Unknown'}</strong>
              <span className="aic-party-email">{inquiry.buyer?.email}</span>
            </div>
            <span className="aic-party-vs">↔</span>
            <div className="aic-party-info">
              <span className="aic-party-badge seller">Seller</span>
              <strong>{inquiry.seller?.name || 'Unknown'}</strong>
              <span className="aic-party-email">{inquiry.seller?.email}</span>
            </div>
          </div>

          {/* Messages */}
          <div className="aic-messages">
            {inquiry.messages.map((msg, i) => {
              const isBuyer = msg.senderRole === 'buyer';
              const isSeller = msg.senderRole === 'seller';
              const isAdmin = msg.senderRole === 'admin';
              const isOffer = msg.message?.startsWith('__OFFER__');

              if (isOffer) {
                return (
                  <div key={msg._id || i} className="aic-msg-system">
                    <span>💰 Offer sent</span>
                  </div>
                );
              }

              return (
                <div key={msg._id || i} className={`aic-msg ${isAdmin ? 'aic-msg-admin' : isBuyer ? 'aic-msg-buyer' : 'aic-msg-seller'}`}>
                  <div className="aic-msg-bubble">
                    {isAdmin && <span className="aic-admin-tag">🛡️ ADMIN</span>}
                    <p>{msg.message}</p>
                    <span className="aic-msg-time">
                      {new Date(msg.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <span className="aic-msg-sender">
                    {isAdmin ? '🛡️ Admin' : msg.sender?.name || (isBuyer ? 'Buyer' : 'Seller')}
                    {isBuyer && <span className="aic-role-tag buyer">Buyer</span>}
                    {isSeller && <span className="aic-role-tag seller">Seller</span>}
                  </span>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Admin reply form */}
          {isDisabled ? (
            <div className="aic-disabled-notice">
              <span>🚫</span>
              <p>This conversation has been disabled by admin.</p>
              <p className="aic-disabled-reason">Reason: {inquiry.disabledByAdmin.reason}</p>
            </div>
          ) : (
            <form className="aic-reply-form" onSubmit={sendAdminReply}>
              <div className="aic-reply-badge">🛡️ Replying as Admin — visible to both parties</div>
              <textarea
                className="aic-reply-input"
                placeholder="Type your admin message..."
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={3}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAdminReply(e); } }}
              />
              <div className="aic-reply-actions">
                <span className="aic-reply-hint">Enter to send · Shift+Enter for new line</span>
                <button type="submit" className="aic-send-btn" disabled={sending || !message.trim()}>
                  {sending ? 'Sending...' : '🛡️ Send as Admin →'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sidebar */}
        <div className="aic-sidebar">
          {/* Laptop details */}
          <div className="aic-sidebar-section">
            <h4>💻 Laptop Details</h4>
            <div className="aic-laptop-card-mini">
              {laptopImage && (
                <img src={laptopImage.startsWith('http') ? laptopImage : `http://localhost:5000${laptopImage}`} alt={laptop?.model} />
              )}
              <div>
                <p className="aic-laptop-name">{laptop?.brand} {laptop?.model}</p>
                <p className="aic-laptop-price">₹{laptop?.price?.toLocaleString()}</p>
                {laptop?.condition && <span className="aic-condition">{laptop.condition}</span>}
              </div>
            </div>
          </div>

          {/* Conversation stats */}
          <div className="aic-sidebar-section">
            <h4>📊 Stats</h4>
            <div className="aic-stat-row">
              <span>Messages</span><strong>{inquiry.messages?.length || 0}</strong>
            </div>
            <div className="aic-stat-row">
              <span>Status</span><strong className={`aic-status-text ${inquiry.status}`}>{inquiry.status?.replace('_', ' ')}</strong>
            </div>
            <div className="aic-stat-row">
              <span>Started</span><strong>{new Date(inquiry.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
            </div>
            <div className="aic-stat-row">
              <span>Last Activity</span><strong>{new Date(inquiry.lastMessageAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</strong>
            </div>
          </div>

          {/* Admin Notes */}
          <div className="aic-sidebar-section">
            <h4 onClick={() => setShowNotes(!showNotes)} className="aic-notes-toggle">
              📝 Admin Notes ({adminNotes.length})
              <span>{showNotes ? '▾' : '▸'}</span>
            </h4>
            {showNotes && (
              <>
                <div className="aic-notes-list">
                  {adminNotes.length === 0 ? (
                    <p className="aic-no-notes">No notes yet</p>
                  ) : (
                    adminNotes.map((n, i) => (
                      <div key={i} className="aic-note-item">
                        <p>{n.note}</p>
                        <span className="aic-note-meta">
                          {n.admin?.name || 'Admin'} · {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="aic-note-form">
                  <textarea
                    placeholder="Add internal note..."
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    rows={2}
                  />
                  <button onClick={addNote} disabled={addingNote || !note.trim()}>
                    {addingNote ? '...' : '+ Add Note'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Disable button */}
          <div className="aic-sidebar-section">
            {isDisabled ? (
              <div className="aic-disabled-badge">🚫 Conversation Disabled</div>
            ) : (
              <button className="aic-disable-btn" onClick={() => setShowDisableModal(true)}>
                🚫 Disable Conversation
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Disable Modal */}
      {showDisableModal && (
        <div className="aic-modal-overlay" onClick={() => setShowDisableModal(false)}>
          <div className="aic-modal" onClick={e => e.stopPropagation()}>
            <h3>🚫 Disable Conversation</h3>
            <p className="aic-modal-desc">
              This will permanently close the conversation. Both buyer and seller will see a one-time dismissal note, and then the conversation will disappear from their lists.
            </p>
            <textarea
              className="aic-modal-textarea"
              placeholder="Reason for disabling (will be shown to both parties)..."
              value={disableReason}
              onChange={e => setDisableReason(e.target.value)}
              rows={3}
            />
            <div className="aic-modal-actions">
              <button className="aic-modal-cancel" onClick={() => { setShowDisableModal(false); setDisableReason(''); }}>Cancel</button>
              <button className="aic-modal-confirm" onClick={handleDisable} disabled={disabling || !disableReason.trim()}>
                {disabling ? 'Disabling...' : '🚫 Disable Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInquiryChat;
