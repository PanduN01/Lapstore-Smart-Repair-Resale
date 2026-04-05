import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../config/api";
import { FiSearch, FiMonitor, FiShoppingCart, FiCheck, FiFilter, FiEye } from "react-icons/fi";
import "./ShopLaptops.css";

const ShopLaptops = () => {
  const navigate = useNavigate();
  const [allLaptops, setAllLaptops] = useState([]);
  const [filteredLaptops, setFilteredLaptops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("search");
  const [addedToCart, setAddedToCart] = useState(null);
  const [description, setDescription] = useState("");
  const [specs, setSpecs] = useState({ brand: "", processor: "", ram: "", storage: "", budget: "" });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { fetchAllLaptops(); }, []);

  const fetchAllLaptops = async () => {
    setLoading(true);
    try { const res = await api.get("/laptops"); setAllLaptops(res.data); setFilteredLaptops(res.data); }
    catch (err) { console.error("Error:", err); }
    finally { setLoading(false); }
  };

  const handleDescriptionSearch = () => {
    if (!description.trim()) { setFilteredLaptops(allLaptops); return; }
    const terms = description.toLowerCase().split(" ");
    setFilteredLaptops(allLaptops.filter(l => { const t = `${l.model} ${l.brand} ${l.specs}`.toLowerCase(); return terms.some(w => t.includes(w)); }));
  };

  const handleSpecsSearch = () => {
    let m = [...allLaptops];
    if (specs.brand) m = m.filter(l => l.brand.toLowerCase() === specs.brand.toLowerCase());
    if (specs.processor) m = m.filter(l => l.specs.toLowerCase().includes(specs.processor.toLowerCase()));
    if (specs.ram) m = m.filter(l => l.specs.toLowerCase().includes(specs.ram.toLowerCase()));
    if (specs.storage) m = m.filter(l => l.specs.toLowerCase().includes(specs.storage.toLowerCase()));
    if (specs.budget) {
      const r = { under30k: { max: 30000 }, "30k50k": { min: 30000, max: 50000 }, "50k80k": { min: 50000, max: 80000 }, "80k120k": { min: 80000, max: 120000 }, above120k: { min: 120000 } }[specs.budget];
      m = m.filter(l => (!r.min || l.price >= r.min) && (!r.max || l.price <= r.max));
    }
    setFilteredLaptops(m);
  };

  const handleClearFilters = () => { setDescription(""); setSpecs({ brand: "", processor: "", ram: "", storage: "", budget: "" }); setFilteredLaptops(allLaptops); };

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

  return (
    <div className="sl-page">
      {/* NAV */}
      <nav className={`sl-nav ${scrolled ? "sl-nav-glass" : ""}`}>
        <Link to="/" className="sl-nav-logo"><div className="sl-logo-icon"><FiMonitor /></div><span>Lap<span className="sl-accent">Store</span></span></Link>
        <div className="sl-nav-links">
          <Link to="/">Home</Link>
          <Link to="/marketplace">Second Hand</Link>
          <Link to="/book-repair">Repair</Link>
        </div>
        <motion.button className="sl-cart-btn" onClick={() => navigate("/cart")} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <FiShoppingCart /> Cart
        </motion.button>
      </nav>

      {/* HERO */}
      <section className="sl-hero">
        <div className="sl-hero-orb sl-orb-1" />
        <div className="sl-hero-orb sl-orb-2" />
        <motion.div className="sl-hero-content" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="sl-hero-badge"><FiShoppingCart /> Premium Collection</span>
          <h1>Find Your Perfect <span className="sl-gradient-text">Laptop</span></h1>
          <p>Describe what you need or filter by specs — we'll match you with the ideal machine</p>
        </motion.div>
      </section>

      {/* TABS + SEARCH */}
      <motion.section className="sl-search-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="sl-tabs">
          <button className={`sl-tab ${activeTab === "search" ? "sl-tab-active" : ""}`} onClick={() => setActiveTab("search")}>
            <FiSearch /> Describe Your Need
          </button>
          <button className={`sl-tab ${activeTab === "specs" ? "sl-tab-active" : ""}`} onClick={() => setActiveTab("specs")}>
            <FiFilter /> Filter by Specs
          </button>
        </div>

        {activeTab === "search" ? (
          <div className="sl-desc-search">
            <textarea placeholder={"Describe what kind of laptop you need...\nExample: I need a laptop for video editing with good graphics card under 50000"} value={description} onChange={e => setDescription(e.target.value)} rows="3" />
            <div className="sl-search-actions">
              <motion.button className="sl-search-btn" onClick={handleDescriptionSearch} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <FiSearch /> Search Laptops
              </motion.button>
              <p className="sl-tip"><strong>Tip:</strong> Mention your work (gaming, programming), budget, or brand preference</p>
            </div>
          </div>
        ) : (
          <div className="sl-specs-search">
            <div className="sl-specs-grid">
              {[
                { label: "Brand", key: "brand", opts: [["", "Any Brand"], ["apple", "Apple"], ["dell", "Dell"], ["hp", "HP"], ["lenovo", "Lenovo"], ["acer", "Acer"], ["asus", "Asus"]] },
                { label: "Processor", key: "processor", opts: [["", "Any Processor"], ["i3", "Intel i3"], ["i5", "Intel i5"], ["i7", "Intel i7"], ["i9", "Intel i9"], ["ryzen 5", "Ryzen 5"], ["ryzen 7", "Ryzen 7"], ["m1", "Apple M1"], ["m2", "Apple M2"]] },
                { label: "RAM", key: "ram", opts: [["", "Any RAM"], ["4gb", "4GB"], ["8gb", "8GB"], ["16gb", "16GB"], ["32gb", "32GB"]] },
                { label: "Storage", key: "storage", opts: [["", "Any Storage"], ["256gb", "256GB SSD"], ["512gb", "512GB SSD"], ["1tb", "1TB SSD"]] },
                { label: "Budget", key: "budget", opts: [["", "Any Budget"], ["under30k", "Under ₹30K"], ["30k50k", "₹30K-50K"], ["50k80k", "₹50K-80K"], ["80k120k", "₹80K-1.2L"], ["above120k", "Above ₹1.2L"]] },
              ].map(f => (
                <div key={f.key} className="sl-spec-field">
                  <label>{f.label}</label>
                  <select value={specs[f.key]} onChange={e => setSpecs({ ...specs, [f.key]: e.target.value })}>
                    {f.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="sl-search-actions">
              <motion.button className="sl-search-btn" onClick={handleSpecsSearch} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <FiSearch /> Search Laptops
              </motion.button>
              <motion.button className="sl-clear-btn" onClick={handleClearFilters} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                Clear All
              </motion.button>
            </div>
          </div>
        )}
      </motion.section>

      {/* RESULTS */}
      <section className="sl-results">
        <div className="sl-results-header">
          <h2>Available <span className="sl-gradient-text">Laptops</span></h2>
          <span className="sl-count">{filteredLaptops.length} laptop{filteredLaptops.length !== 1 ? "s" : ""} found</span>
        </div>

        {loading ? (
          <div className="sl-loading"><div className="sl-loader"><div /><div /><div /></div><p>Finding the best laptops...</p></div>
        ) : filteredLaptops.length === 0 ? (
          <motion.div className="sl-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="sl-empty-icon">🔍</div>
            <h3>No laptops found</h3>
            <p>Try adjusting your search or browse all laptops.</p>
            <motion.button onClick={handleClearFilters} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>Browse All Laptops</motion.button>
          </motion.div>
        ) : (
          <motion.div className="sl-grid" layout>
            {filteredLaptops.map((laptop, i) => (
              <motion.div key={laptop._id} className="sl-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.4 }} whileHover={{ y: -8 }}>
                <div className="sl-card-img-wrap">
                  {getImg(laptop) ? <img src={getImg(laptop)} alt={laptop.model} /> : <div className="sl-card-placeholder">💻</div>}
                  <div className="sl-card-overlay">
                    <motion.button onClick={() => navigate(`/laptop/${laptop._id}`)} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                      <FiEye /> Quick View
                    </motion.button>
                  </div>
                </div>
                <div className="sl-card-body">
                  <span className="sl-card-brand">{laptop.brand}</span>
                  <h3>{laptop.model}</h3>
                  <p className="sl-card-specs">{laptop.specs}</p>
                  <span className="sl-card-price">₹{laptop.price?.toLocaleString()}</span>
                  <div className="sl-card-actions">
                    <motion.button className="sl-view-btn" onClick={() => navigate(`/laptop/${laptop._id}`)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                      View Details
                    </motion.button>
                    <motion.button className={`sl-buy-btn ${addedToCart === laptop._id ? "sl-added" : ""}`} onClick={() => addToCart(laptop)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                      {addedToCart === laptop._id ? <><FiCheck /> Added</> : <><FiShoppingCart /> Add to Cart</>}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>
    </div>
  );
};

export default ShopLaptops;
