import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/api";
import "./InquiryList.css";

const MyInquiries = () => {
  const navigate = useNavigate();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInquiries = () => {
    api.get("/marketplace/inquiries/my-inquiries")
      .then(res => setInquiries(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchInquiries(); }, []);

  const getLastMessage = (inquiry) => {
    const msgs = inquiry.messages;
    return msgs.length > 0 ? msgs[msgs.length - 1].message : "No messages yet";
  };

  const getLaptopImage = (laptop) => {
    const img = laptop?.images?.[0] || laptop?.imageUrl;
    if (!img) return null;
    return img.startsWith("http") ? img : `http://localhost:5000${img}`;
  };

  const handleAcknowledge = async (inquiryId) => {
    try {
      await api.post(`/marketplace/inquiries/${inquiryId}/acknowledge-disable`);
      setInquiries(prev => prev.filter(i => i._id !== inquiryId));
    } catch (err) {
      console.error("Acknowledge error:", err);
    }
  };

  return (
    <div className="il-page">
      <div className="il-header">
        <button className="il-back" onClick={() => navigate("/dashboard")}>← Dashboard</button>
        <h1 className="il-title">💬 My Inquiries</h1>
        <span className="il-count">{inquiries.length} conversation{inquiries.length !== 1 ? "s" : ""}</span>
      </div>

      <div className="il-content">
        {loading ? (
          <div className="il-loading"><div className="il-spinner" /><p>Loading...</p></div>
        ) : inquiries.length === 0 ? (
          <div className="il-empty">
            <div className="il-empty-icon">💬</div>
            <h3>No inquiries yet</h3>
            <p>Browse the marketplace and make an offer on a laptop you like.</p>
            <button onClick={() => navigate("/dashboard")}>Go to Dashboard</button>
          </div>
        ) : (
          <div className="il-list">
            {inquiries.map(inquiry => {
              const isDisabled = inquiry.disabledByAdmin?.disabled;

              if (isDisabled) {
                return (
                  <div key={inquiry._id} className="il-item il-item-disabled">
                    <div className="il-disabled-notice">
                      <div className="il-disabled-icon">🛡️</div>
                      <div className="il-disabled-info">
                        <p className="il-disabled-title">
                          Conversation for <strong>{inquiry.laptop?.brand} {inquiry.laptop?.model}</strong> has been disabled by Admin
                        </p>
                        <p className="il-disabled-reason">Reason: {inquiry.disabledByAdmin.reason}</p>
                      </div>
                      <button className="il-dismiss-btn" onClick={() => handleAcknowledge(inquiry._id)}>
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={inquiry._id} className="il-item" onClick={() => navigate(`/inquiry/${inquiry._id}`)}>
                  <div className="il-item-img">
                    {getLaptopImage(inquiry.laptop) ? (
                      <img src={getLaptopImage(inquiry.laptop)} alt={inquiry.laptop?.model} />
                    ) : <span>💻</span>}
                  </div>
                  <div className="il-item-info">
                    <p className="il-item-laptop">{inquiry.laptop?.brand} {inquiry.laptop?.model}</p>
                    <p className="il-item-price">₹{inquiry.laptop?.price?.toLocaleString()}</p>
                    <p className="il-item-last">{getLastMessage(inquiry)}</p>
                  </div>
                  <div className="il-item-meta">
                    <span className={`il-item-status il-status-${inquiry.status}`}>{inquiry.status.replace("_", " ")}</span>
                    <span className="il-item-time">
                      {new Date(inquiry.lastMessageAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                    <span className="il-item-seller">Seller: {inquiry.seller?.name || "—"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyInquiries;
