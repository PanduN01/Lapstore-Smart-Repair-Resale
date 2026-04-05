import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../config/api";
import { FiMonitor, FiShoppingCart, FiSearch, FiFilter, FiMessageSquare, FiStar, FiShield, FiTrendingUp, FiChevronRight, FiX, FiEye, FiTag } from "react-icons/fi";
import "./Marketplace.css";

const Marketplace = () => {
  const navigate = useNavigate();
  const [laptops, setLaptops] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ brand: "", condition: "", maxPrice: "" });
  const [addedToCart, setAddedToCart] = useState(null);
  const [offerModal, setOfferModal] = useState(null);
  const [offerMessage, setOfferMessage] = useState("");
  const [sendingOffer, setSendingOffer] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    api.get("/marketplace/laptops")
      .then(res => {
        setLaptops(res.data.laptops || []);
        setFiltered(res.data.laptops || []);
      })
      .catch(err => console.error("Marketplace fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = [...laptops];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(l => `${l.brand} ${l.model} ${l.specs}`.toLowerCase().includes(q));
    }
    if (filters.brand) result = result.filter(l => l.brand.toLowerCase() === filters.brand.toLowerCase());
    if (filters.condition) result = result.filter(l => l.condition === filters.condition);
    if (filters.maxPrice) result = result.filter(l => l.price <= Number(filters.maxPrice));
    setFiltered(result);
  }, [search, filters, laptops]);

  const addToCart = (laptop) => {
    const token = localStorage.getItem("token");
    if (!token) { alert("Please login first!"); navigate("/login"); return; }
    const cart = JSON.parse(localStorage.getItem("cartItems") || "[]");
    if (cart.find(i => i._id === laptop._id)) { alert("Already in cart!"); return; }
    cart.push({ ...laptop, quantity: 1 });
    localStorage.setItem("cartItems", JSON.stringify(cart));
    setAddedToCart(laptop._id);
    setTimeout(() => setAddedToCart(null), 2000);
  };

  const openOfferModal = (laptop) => {
    const token = localStorage.getItem("token");
    if (!token) { alert("Please login to make an offer!"); navigate("/login"); return; }
    setOfferModal(laptop);
    setOfferMessage(`Hi, I'm interested in your ${laptop.brand} ${laptop.model}. Is the price negotiable?`);
  };

  const sendOffer = async () => {
    if (!offerMessage.trim()) return;
    setSendingOffer(true);
    try {
      const res = await api.post("/marketplace/inquiries", {
        laptopId: offerModal._id,
        message: offerMessage.trim()
      });
      setOfferModal(null);
      setOfferMessage("");
      navigate(`/inquiry/${res.data.inquiry._id}`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send offer");
    } finally {
      setSendingOffer(false);
    }
  };

  const getImage = (laptop) => {
    const img = laptop.images?.[0] || laptop.imageUrl;
    if (!img) return null;
    return img.startsWith("http") ? img : `http://localhost:5000${img}`;
  };

  const uniqueBrands = [...new Set(laptops.map(l => l.brand))].sort();

  return (
    <div className="mp-page">
      {/* ═══ NAVBAR ═══ */}
      <nav className={`mp-nav ${scrolled ? "mp-nav-glass" : ""}`}>
        <Link to="/" className="mp-nav-logo">
          <div className="mp-logo-icon"><FiMonitor /></div>
          <span>Lap<span className="mp-logo-accent">Store</span></span>
        </Link>
        <div className="mp-nav-links">
          <Link to="/shop-laptops">New Laptops</Link>
          <Link to="/marketplace" className="mp-nav-active">Second Hand</Link>
          <Link to="/my-inquiries">My Chats</Link>
          <Link to="/book-repair">Repair</Link>
          <Link to="/sell-laptop">Sell Laptop</Link>
        </div>
        <motion.button className="mp-nav-cart" onClick={() => navigate("/cart")}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <FiShoppingCart /> <span>Cart</span>
        </motion.button>
      </nav>

      {/* ═══ HERO BANNER ═══ */}
      <section className="mp-hero">
        <div className="mp-hero-bg">
          <div className="mp-hero-orb mp-orb-1" />
          <div className="mp-hero-orb mp-orb-2" />
          <div className="mp-hero-orb mp-orb-3" />
        </div>
        <motion.div className="mp-hero-content"
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="mp-hero-badge">🔄 Second Hand Marketplace</span>
          <h1 className="mp-hero-title">
            Premium Pre-Owned <span className="mp-gradient-text">Laptops</span>
          </h1>
          <p className="mp-hero-desc">
            Verified, inspected & priced by our expert team — buy with confidence
          </p>
          <div className="mp-hero-stats">
            <div className="mp-stat"><FiShield className="mp-stat-icon" /><div><strong>{laptops.length}+</strong><span>Verified Laptops</span></div></div>
            <div className="mp-stat-divider" />
            <div className="mp-stat"><FiStar className="mp-stat-icon" /><div><strong>100%</strong><span>Quality Checked</span></div></div>
            <div className="mp-stat-divider" />
            <div className="mp-stat"><FiTrendingUp className="mp-stat-icon" /><div><strong>Best</strong><span>Market Prices</span></div></div>
          </div>
        </motion.div>
      </section>

      {/* ═══ FILTERS ═══ */}
      <motion.section className="mp-filters"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="mp-filters-inner">
          <div className="mp-search-box">
            <FiSearch className="mp-search-icon" />
            <input type="text" placeholder="Search brand, model, specs..." value={search}
              onChange={e => setSearch(e.target.value)} className="mp-search-input" />
          </div>
          <div className="mp-filter-pills">
            <div className="mp-filter-pill">
              <FiFilter />
              <select value={filters.brand} onChange={e => setFilters({ ...filters, brand: e.target.value })}>
                <option value="">All Brands</option>
                {uniqueBrands.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="mp-filter-pill">
              <FiTag />
              <select value={filters.condition} onChange={e => setFilters({ ...filters, condition: e.target.value })}>
                <option value="">All Conditions</option>
                {["Excellent", "Good", "Average", "Damaged"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="mp-filter-pill">
              <span>₹</span>
              <select value={filters.maxPrice} onChange={e => setFilters({ ...filters, maxPrice: e.target.value })}>
                <option value="">Any Price</option>
                <option value="20000">Under ₹20,000</option>
                <option value="40000">Under ₹40,000</option>
                <option value="60000">Under ₹60,000</option>
                <option value="80000">Under ₹80,000</option>
              </select>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ═══ RESULTS ═══ */}
      <section className="mp-results">
        <div className="mp-results-header">
          <h2 className="mp-results-title">
            Available <span className="mp-gradient-text">Laptops</span>
          </h2>
          <p className="mp-results-count">{filtered.length} laptop{filtered.length !== 1 ? "s" : ""} found</p>
        </div>

        {loading ? (
          <div className="mp-loading">
            <div className="mp-loader"><div /><div /><div /></div>
            <p>Discovering laptops for you...</p>
          </div>
        ) : filtered.length === 0 ? (
          <motion.div className="mp-empty" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="mp-empty-icon">🔍</div>
            <h3>No laptops found</h3>
            <p>Try adjusting your filters or check back later.</p>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => { setSearch(""); setFilters({ brand: "", condition: "", maxPrice: "" }); }}>
              Clear All Filters
            </motion.button>
          </motion.div>
        ) : (
          <motion.div className="mp-grid" layout>
            {filtered.map((laptop, index) => (
              <motion.div key={laptop._id} className="mp-card"
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06, duration: 0.4 }} layout
                whileHover={{ y: -8 }}>
                <div className="mp-card-img-wrap">
                  {getImage(laptop) ? (
                    <img src={getImage(laptop)} alt={laptop.model} className="mp-card-img" />
                  ) : (
                    <div className="mp-card-placeholder">💻</div>
                  )}
                  <div className="mp-card-overlay">
                    <motion.button className="mp-quick-view" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => navigate(`/laptop/${laptop._id}`)}>
                      <FiEye /> Quick View
                    </motion.button>
                  </div>
                  <span className={`mp-badge-condition mp-cond-${laptop.condition?.toLowerCase()}`}>
                    {laptop.condition}
                  </span>
                  <span className="mp-badge-verified"><FiShield /> Verified</span>
                </div>

                <div className="mp-card-body">
                  <div className="mp-card-brand-row">
                    <span className="mp-card-brand">{laptop.brand}</span>
                  </div>
                  <h3 className="mp-card-title">{laptop.model}</h3>
                  <p className="mp-card-specs">{laptop.specs}</p>
                  {laptop.highlights?.length > 0 && (
                    <ul className="mp-card-highlights">
                      {laptop.highlights.slice(0, 2).map((h, i) => (
                        <li key={i}>✓ {h}</li>
                      ))}
                    </ul>
                  )}
                  <div className="mp-card-price-row">
                    <span className="mp-card-price">₹{laptop.price?.toLocaleString()}</span>
                  </div>
                  <div className="mp-card-actions">
                    <motion.button className="mp-btn-offer" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={() => openOfferModal(laptop)}>
                      <FiMessageSquare /> Offer
                    </motion.button>
                    <motion.button className={`mp-btn-buy ${addedToCart === laptop._id ? "mp-btn-added" : ""}`}
                      whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={() => addToCart(laptop)}>
                      {addedToCart === laptop._id ? "✓ Added" : <><FiShoppingCart /> Buy Now</>}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* ═══ OFFER MODAL ═══ */}
      <AnimatePresence>
        {offerModal && (
          <motion.div className="mp-modal-overlay" onClick={() => setOfferModal(null)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="mp-modal" onClick={e => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }} transition={{ type: "spring", damping: 25 }}>
              <div className="mp-modal-header">
                <div className="mp-modal-icon"><FiMessageSquare /></div>
                <h3>Make an Offer</h3>
                <button className="mp-modal-close" onClick={() => setOfferModal(null)}><FiX /></button>
              </div>
              <div className="mp-modal-laptop-info">
                <strong>{offerModal.brand} {offerModal.model}</strong>
                <span className="mp-modal-price">₹{offerModal.price?.toLocaleString()}</span>
              </div>
              <p className="mp-modal-hint">
                Send a message to the seller. You can negotiate the price, ask questions, or arrange a meeting.
              </p>
              <textarea className="mp-modal-textarea" rows={4} value={offerMessage}
                onChange={e => setOfferMessage(e.target.value)} placeholder="Type your offer or question..." />
              <div className="mp-modal-actions">
                <motion.button className="mp-modal-cancel" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setOfferModal(null)}>Cancel</motion.button>
                <motion.button className="mp-modal-send" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={sendOffer} disabled={sendingOffer || !offerMessage.trim()}>
                  {sendingOffer ? "Sending..." : <>Send Message <FiChevronRight /></>}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Marketplace;
