import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../config/api";
import "./InquiryChat.css";

// Parses __OFFER__:<id> marker from message text
const parseOfferMessage = (text) => {
  const match = text?.match(/^__OFFER__:(.+)$/);
  return match ? match[1] : null;
};

// Countdown timer component
const Countdown = ({ expiresAt }) => {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const calc = () => {
      const diff = new Date(expiresAt) - new Date();
      if (diff <= 0) { setTimeLeft("Expired"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    };
    calc();
    const t = setInterval(calc, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  return <span className={`ic-offer-countdown ${timeLeft === "Expired" ? "expired" : ""}`}>⏱ {timeLeft}</span>;
};

// Offer card — shown inline in the message list
const OfferCard = ({ offerId, isBuyer, onAccepted, onDeclined }) => {
  const [offer, setOffer] = useState(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    api.get(`/marketplace/offers/${offerId}`)
      .then(res => setOffer(res.data))
      .catch(() => {});
  }, [offerId]);

  const accept = async () => {
    setActing(true);
    try {
      await api.post(`/marketplace/offers/${offerId}/accept`);
      setOffer(prev => ({ ...prev, status: "accepted" }));
      onAccepted(offer);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to accept offer");
    } finally { setActing(false); }
  };

  const decline = async () => {
    if (!window.confirm("Decline this offer?")) return;
    setActing(true);
    try {
      await api.post(`/marketplace/offers/${offerId}/decline`);
      setOffer(prev => ({ ...prev, status: "declined" }));
      onDeclined();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to decline offer");
    } finally { setActing(false); }
  };

  if (!offer) return <div className="ic-offer-card ic-offer-loading">Loading offer...</div>;

  const saving = offer.originalPrice - offer.offeredPrice;
  const savingPct = Math.round((saving / offer.originalPrice) * 100);

  return (
    <div className={`ic-offer-card ic-offer-${offer.status}`}>
      <div className="ic-offer-header">
        <span className="ic-offer-icon">💰</span>
        <span className="ic-offer-title">
          {offer.status === "pending" ? "Special Offer from Seller" :
           offer.status === "accepted" ? "✅ Offer Accepted" :
           offer.status === "declined" ? "❌ Offer Declined" : "⏰ Offer Expired"}
        </span>
        {offer.status === "pending" && <Countdown expiresAt={offer.expiresAt} />}
      </div>

      <div className="ic-offer-prices">
        <div className="ic-offer-original">
          <span className="ic-offer-label">Listed Price</span>
          <span className="ic-offer-value strikethrough">₹{offer.originalPrice?.toLocaleString()}</span>
        </div>
        <div className="ic-offer-arrow">→</div>
        <div className="ic-offer-new">
          <span className="ic-offer-label">Offer Price</span>
          <span className="ic-offer-value highlight">₹{offer.offeredPrice?.toLocaleString()}</span>
        </div>
        <div className="ic-offer-saving">
          <span>Save ₹{saving.toLocaleString()} ({savingPct}% off)</span>
        </div>
      </div>

      {isBuyer && offer.status === "pending" && (
        <div className="ic-offer-actions">
          <button className="ic-offer-accept" onClick={accept} disabled={acting}>
            {acting ? "..." : "✓ Accept Offer"}
          </button>
          <button className="ic-offer-decline" onClick={decline} disabled={acting}>
            {acting ? "..." : "✗ Decline"}
          </button>
        </div>
      )}

      {isBuyer && offer.status === "accepted" && (
        <p className="ic-offer-note">🛒 You can now buy this laptop at the negotiated price below.</p>
      )}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const InquiryChat = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [inquiry, setInquiry] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [acceptedOffer, setAcceptedOffer] = useState(null);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [creatingOffer, setCreatingOffer] = useState(false);
  const bottomRef = useRef(null);
  const pollingRef = useRef(null);
  const lastMsgCountRef = useRef(0);
  const isMountedRef = useRef(true);

  // ─── Fetch inquiry (used for both initial load and polling) ──────────────
  const fetchMessages = useCallback(async (isPolling = false) => {
    try {
      const res = await api.get(`/marketplace/inquiries/${id}`);
      if (!isMountedRef.current) return;

      const data = res.data;
      const newCount = data.messages?.length || 0;

      // During polling: only update state if message count changed (new messages arrived)
      if (isPolling && newCount === lastMsgCountRef.current) {
        return; // No new messages, skip re-render
      }

      lastMsgCountRef.current = newCount;
      setInquiry(data);
    } catch (err) {
      if (!isPolling) console.error("Fetch inquiry error:", err);
    } finally {
      if (!isPolling) setLoading(false);
    }
  }, [id]);

  // ─── Mount: load data + start polling ────────────────────────────────────
  useEffect(() => {
    isMountedRef.current = true;
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setCurrentUserId(user._id || user.id);

    // Initial load
    fetchMessages(false);

    // Poll every 2 seconds for new messages
    pollingRef.current = setInterval(() => {
      if (isMountedRef.current) {
        fetchMessages(true);
      }
    }, 2000);

    // Cleanup on unmount
    return () => {
      isMountedRef.current = false;
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [id, fetchMessages]);

  // Auto-scroll when messages change
  useEffect(() => {
    if (inquiry?.messages?.length) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [inquiry?.messages?.length]);

  // ─── Send a reply ────────────────────────────────────────────────────────
  const sendReply = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const res = await api.post(`/marketplace/inquiries/${id}/reply`, { message: message.trim() });
      const updatedInquiry = res.data.inquiry;
      lastMsgCountRef.current = updatedInquiry.messages?.length || 0;
      setInquiry(updatedInquiry);
      setMessage("");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  // ─── Create offer ────────────────────────────────────────────────────────
  const createOffer = async () => {
    const price = Number(offerPrice);
    if (!price || price <= 0) { alert("Enter a valid price"); return; }
    setCreatingOffer(true);
    try {
      const res = await api.post(`/marketplace/inquiries/${id}/offer`, { offeredPrice: price });
      const updatedInquiry = res.data.inquiry;
      lastMsgCountRef.current = updatedInquiry.messages?.length || 0;
      setInquiry(updatedInquiry);
      setShowOfferModal(false);
      setOfferPrice("");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create offer");
    } finally {
      setCreatingOffer(false);
    }
  };

  const handleOfferAccepted = useCallback((offer) => {
    setAcceptedOffer(offer);
    fetchMessages(false);
  }, [fetchMessages]);

  const handleOfferDeclined = useCallback(() => {
    fetchMessages(false);
  }, [fetchMessages]);

  // Add to cart at negotiated price
  const buyAtOfferPrice = () => {
    if (!acceptedOffer) return;
    const laptop = inquiry.laptop;
    const cart = JSON.parse(localStorage.getItem("cartItems") || "[]");
    if (cart.find(i => i._id === laptop._id)) {
      alert("Already in cart!");
      navigate("/cart");
      return;
    }
    cart.push({
      ...laptop,
      quantity: 1,
      price: acceptedOffer.offeredPrice,
      customOfferId: acceptedOffer._id,
      originalPrice: acceptedOffer.originalPrice
    });
    localStorage.setItem("cartItems", JSON.stringify(cart));
    navigate("/cart");
  };

  // Add to cart at original price
  const buyAtOriginalPrice = () => {
    const laptop = inquiry.laptop;
    const cart = JSON.parse(localStorage.getItem("cartItems") || "[]");
    if (cart.find(i => i._id === laptop._id)) { alert("Already in cart!"); navigate("/cart"); return; }
    cart.push({ ...laptop, quantity: 1 });
    localStorage.setItem("cartItems", JSON.stringify(cart));
    navigate("/cart");
  };

  if (loading) return <div className="ic-loading"><div className="ic-spinner" /><p>Loading chat...</p></div>;
  if (!inquiry) return <div className="ic-loading"><p>Inquiry not found.</p></div>;

  const laptop = inquiry.laptop;
  const isBuyer = inquiry.buyer?._id?.toString() === currentUserId || inquiry.buyer?._id === currentUserId;
  const isSeller = inquiry.seller?._id?.toString() === currentUserId || inquiry.seller?._id === currentUserId;
  const otherParty = isBuyer ? inquiry.seller : inquiry.buyer;
  const laptopImage = laptop?.images?.[0] || laptop?.imageUrl;

  return (
    <div className="ic-page">
      {/* Header */}
      <div className="ic-header">
        <button className="ic-back" onClick={() => navigate(isBuyer ? "/my-inquiries" : "/seller-inquiries")}>
          ← Back
        </button>
        <div className="ic-header-info">
          <span className="ic-header-title">{laptop?.brand} {laptop?.model}</span>
          <span className={`ic-status ic-status-${inquiry.status}`}>{inquiry.status.replace("_", " ")}</span>
        </div>
        <span className="ic-header-price">₹{laptop?.price?.toLocaleString()}</span>
      </div>

      <div className="ic-body">
        {/* Laptop summary card */}
        <div className="ic-laptop-card">
          <div className="ic-laptop-img">
            {laptopImage
              ? <img src={laptopImage.startsWith("http") ? laptopImage : `http://localhost:5000${laptopImage}`} alt={laptop?.model} />
              : <span>💻</span>}
          </div>
          <div className="ic-laptop-info">
            <p className="ic-laptop-name">{laptop?.brand} {laptop?.model}</p>
            <p className="ic-laptop-specs">{laptop?.specs}</p>
            <p className="ic-laptop-price">₹{laptop?.price?.toLocaleString()}</p>
            {laptop?.condition && <span className="ic-condition">{laptop.condition}</span>}
          </div>
          <div className="ic-laptop-actions">
            {isBuyer && inquiry.status !== "closed" && (
              acceptedOffer ? (
                <button className="ic-buy-btn ic-buy-offer" onClick={buyAtOfferPrice}>
                  🛒 Buy at ₹{acceptedOffer.offeredPrice?.toLocaleString()}
                </button>
              ) : (
                <button className="ic-buy-btn" onClick={buyAtOriginalPrice}>
                  🛒 Buy Now
                </button>
              )
            )}
            {isSeller && inquiry.status !== "closed" && (
              <button className="ic-create-offer-btn" onClick={() => { setOfferPrice(""); setShowOfferModal(true); }}>
                📝 Create Offer
              </button>
            )}
            <button className="ic-view-btn" onClick={() => navigate(`/laptop/${laptop?._id}`)}>
              View Listing
            </button>
          </div>
        </div>

        {/* Chat with */}
        <div className="ic-chat-with">
          Chatting with <strong>{otherParty?.name || "User"}</strong>
          {isBuyer && <span className="ic-role-badge">Seller</span>}
          {isSeller && <span className="ic-role-badge ic-role-buyer">Buyer</span>}
        </div>

        {/* Messages */}
        <div className="ic-messages">
          {inquiry.messages.map((msg, i) => {
            const offerId = parseOfferMessage(msg.message);
            const isMe = msg.sender?._id?.toString() === currentUserId || msg.sender === currentUserId;
            const isAdminMsg = msg.senderRole === 'admin';

            if (offerId) {
              return (
                <div key={msg._id || i} className="ic-msg-offer-wrap">
                  <OfferCard
                    offerId={offerId}
                    isBuyer={isBuyer}
                    onAccepted={handleOfferAccepted}
                    onDeclined={handleOfferDeclined}
                  />
                </div>
              );
            }

            return (
              <div key={msg._id || i} className={`ic-msg ${isAdminMsg ? "ic-msg-admin" : isMe ? "ic-msg-me" : "ic-msg-them"}`}>
                <div className="ic-msg-bubble">
                  {isAdminMsg && <span className="ic-admin-tag">🛡️ ADMIN</span>}
                  <p>{msg.message}</p>
                  <span className="ic-msg-time">
                    {new Date(msg.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <span className="ic-msg-sender">{isAdminMsg ? "🛡️ Admin" : isMe ? "You" : (msg.sender?.name || otherParty?.name)}</span>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Reply box */}
        {inquiry.status !== "closed" ? (
          <form className="ic-reply-form" onSubmit={sendReply}>
            <textarea
              className="ic-reply-input"
              placeholder="Type your message..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={3}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(e); } }}
            />
            <div className="ic-reply-actions">
              <span className="ic-reply-hint">Enter to send · Shift+Enter for new line</span>
              <button type="submit" className="ic-send-btn" disabled={sending || !message.trim()}>
                {sending ? "Sending..." : "Send →"}
              </button>
            </div>
          </form>
        ) : (
          <div className="ic-closed-notice">This inquiry is closed.</div>
        )}
      </div>

      {/* Create Offer Modal */}
      {showOfferModal && (
        <div className="ic-modal-overlay" onClick={() => setShowOfferModal(false)}>
          <div className="ic-modal" onClick={e => e.stopPropagation()}>
            <div className="ic-modal-header">
              <h3>📝 Create a Special Offer</h3>
              <button className="ic-modal-close" onClick={() => setShowOfferModal(false)}>✕</button>
            </div>
            <div className="ic-modal-info">
              <span>Listed price:</span>
              <strong>₹{laptop?.price?.toLocaleString()}</strong>
            </div>
            <p className="ic-modal-hint">
              Set a reduced price exclusively for this buyer. The offer expires in 24 hours.
              The marketplace listing price stays unchanged for other buyers.
            </p>
            <div className="ic-modal-input-wrap">
              <span className="ic-modal-rupee">₹</span>
              <input
                type="number"
                className="ic-modal-input"
                placeholder="Enter your offer price"
                value={offerPrice}
                onChange={e => setOfferPrice(e.target.value)}
                min={1}
                max={laptop?.price - 1}
                autoFocus
              />
            </div>
            {offerPrice && Number(offerPrice) > 0 && Number(offerPrice) < laptop?.price && (
              <div className="ic-modal-saving">
                Buyer saves ₹{(laptop.price - Number(offerPrice)).toLocaleString()}
                ({Math.round(((laptop.price - Number(offerPrice)) / laptop.price) * 100)}% off)
              </div>
            )}
            <div className="ic-modal-actions">
              <button className="ic-modal-cancel" onClick={() => setShowOfferModal(false)}>Cancel</button>
              <button
                className="ic-modal-send"
                onClick={createOffer}
                disabled={creatingOffer || !offerPrice || Number(offerPrice) <= 0 || Number(offerPrice) >= laptop?.price}
              >
                {creatingOffer ? "Sending..." : "Send Offer →"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InquiryChat;
