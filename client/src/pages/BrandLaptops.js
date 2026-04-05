import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../config/api";
import { FiMonitor, FiShoppingCart, FiCheck, FiSearch, FiArrowLeft, FiEye } from "react-icons/fi";
import "./BrandLaptops.css";

const BrandLaptops = () => {
  const { brand } = useParams();
  const navigate = useNavigate();
  const [laptops, setLaptops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [addedToCart, setAddedToCart] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const fetchLaptops = async () => {
      setLoading(true);
      try { const res = await api.get(`/laptops/brand/${brand}`); setLaptops(res.data || []); }
      catch (err) { console.error("Error:", err); setLaptops([]); }
      finally { setLoading(false); }
    };
    fetchLaptops();
  }, [brand]);

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const filtered = laptops.filter(l => `${l.model} ${l.specs}`.toLowerCase().includes(searchQuery.toLowerCase()));

  const addToCart = (laptop) => {
    const t = localStorage.getItem("token");
    if (!t) { alert("Please login first!"); navigate("/login"); return; }
    const cart = JSON.parse(localStorage.getItem("cartItems") || "[]");
    const ex = cart.find(i => i._id === laptop._id);
    if (ex) ex.quantity += 1; else cart.push({ ...laptop, quantity: 1 });
    localStorage.setItem("cartItems", JSON.stringify(cart));
    setAddedToCart(laptop._id);
    setTimeout(() => setAddedToCart(null), 2000);
  };

  const getImg = (l) => { const i = l.imageUrl; if (!i) return null; return i.startsWith("http") ? i : `http://localhost:5000${i}`; };

  const brandColors = {
    apple: { primary: "#a855f7", secondary: "#7c3aed" },
    dell: { primary: "#3b82f6", secondary: "#2563eb" },
    hp: { primary: "#06b6d4", secondary: "#0891b2" },
    lenovo: { primary: "#ef4444", secondary: "#dc2626" },
    acer: { primary: "#10b981", secondary: "#059669" },
    asus: { primary: "#f59e0b", secondary: "#d97706" },
  };
  const bc = brandColors[brand.toLowerCase()] || { primary: "#6366f1", secondary: "#4f46e5" };

  return (
    <div className="bl-page">
      {/* NAV */}
      <nav className={`bl-nav ${scrolled ? "bl-nav-glass" : ""}`}>
        <Link to="/" className="bl-nav-logo"><div className="bl-logo-icon"><FiMonitor /></div><span>Lap<span className="bl-logo-accent">Store</span></span></Link>
        <div className="bl-nav-links">
          <Link to="/">Home</Link>
          <Link to="/shop-laptops">All Laptops</Link>
        </div>
        <motion.button className="bl-cart-btn" onClick={() => navigate("/cart")} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <FiShoppingCart /> Cart
        </motion.button>
      </nav>

      {/* HERO */}
      <section className="bl-hero" style={{ background: `linear-gradient(135deg, #0f0f1a 0%, ${bc.primary}12 40%, ${bc.secondary}10 70%, #0f0f1a 100%)` }}>
        <div className="bl-hero-orb bl-orb-1" style={{ background: `radial-gradient(circle, ${bc.primary}60, transparent)` }} />
        <div className="bl-hero-orb bl-orb-2" style={{ background: `radial-gradient(circle, ${bc.secondary}40, transparent)` }} />
        <motion.div className="bl-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <motion.button className="bl-back-link" onClick={() => navigate("/shop-laptops")} whileHover={{ x: -4 }}>
            <FiArrowLeft /> All Laptops
          </motion.button>
          <h1><span className="bl-gradient-text" style={{ backgroundImage: `linear-gradient(135deg, ${bc.primary}, ${bc.secondary})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{cap(brand)}</span> Laptops</h1>
          <p>Browse our complete collection of {cap(brand)} laptops</p>
        </motion.div>

        {/* SEARCH BAR */}
        <motion.div className="bl-hero-search" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <FiSearch className="bl-search-icon" />
          <input type="text" placeholder={`Search ${cap(brand)} laptops...`} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </motion.div>
      </section>

      {/* RESULTS */}
      <section className="bl-results">
        <div className="bl-results-header">
          <h2>{cap(brand)} Collection</h2>
          <span className="bl-count">{filtered.length} laptop{filtered.length !== 1 ? "s" : ""} found</span>
        </div>

        {loading ? (
          <div className="bl-loading"><div className="bl-loader"><div style={{ background: bc.primary }}/><div style={{ background: bc.primary }}/><div style={{ background: bc.primary }}/></div><p>Loading {cap(brand)} laptops...</p></div>
        ) : filtered.length === 0 ? (
          <motion.div className="bl-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="bl-empty-icon">🔍</div>
            <h3>No {cap(brand)} laptops found</h3>
            <p>Try adjusting your search or browse all brands.</p>
            <motion.button onClick={() => navigate("/shop-laptops")} whileHover={{ scale: 1.05 }}>Browse All Laptops</motion.button>
          </motion.div>
        ) : (
          <div className="bl-grid">
            {filtered.map((laptop, i) => (
              <motion.div key={laptop._id} className="bl-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.4 }} whileHover={{ y: -8 }}>
                <div className="bl-card-img">
                  {getImg(laptop) ? <img src={getImg(laptop)} alt={laptop.model} /> : <div className="bl-placeholder">💻</div>}
                  <div className="bl-card-overlay">
                    <motion.button onClick={() => navigate(`/laptop/${laptop._id}`)} whileHover={{ scale: 1.1 }}>
                      <FiEye /> Quick View
                    </motion.button>
                  </div>
                </div>
                <div className="bl-card-body">
                  <span className="bl-card-brand" style={{ color: bc.primary }}>{laptop.brand}</span>
                  <h3>{laptop.model}</h3>
                  <p className="bl-card-specs">{laptop.specs}</p>
                  <span className="bl-card-price">₹{laptop.price?.toLocaleString()}</span>
                  <div className="bl-card-actions">
                    <motion.button className="bl-view-btn" onClick={() => navigate(`/laptop/${laptop._id}`)} whileHover={{ scale: 1.03 }}>View Details</motion.button>
                    <motion.button className={`bl-buy-btn ${addedToCart === laptop._id ? "bl-added" : ""}`} style={{ background: addedToCart === laptop._id ? 'linear-gradient(135deg,#10b981,#059669)' : `linear-gradient(135deg, ${bc.primary}, ${bc.secondary})` }} onClick={() => addToCart(laptop)} whileHover={{ scale: 1.03 }}>
                      {addedToCart === laptop._id ? <><FiCheck /> Added</> : <><FiShoppingCart /> Add to Cart</>}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default BrandLaptops;
