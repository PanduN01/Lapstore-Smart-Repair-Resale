import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../config/api";
import { FiMonitor, FiShoppingCart, FiCheck, FiArrowLeft, FiChevronRight, FiShield, FiTruck, FiPhone, FiRotateCcw, FiChevronLeft } from "react-icons/fi";
import "./LaptopDetails.css";

const LaptopDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [laptop, setLaptop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addedToCart, setAddedToCart] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const BACKEND_URL = "http://localhost:5000";

  useEffect(() => {
    const fetchLaptop = async () => {
      setLoading(true);
      try { const res = await api.get(`/laptops/${id}`); setLaptop(res.data); }
      catch (err) { console.error("Error:", err); setLaptop(null); }
      finally { setLoading(false); }
    };
    fetchLaptop();
  }, [id]);

  const isMarketplace = laptop?.source === 'user_sell';

  const addToCart = () => {
    const t = localStorage.getItem("token");
    if (!t) { alert("Please login first!"); navigate("/login"); return; }
    const cart = JSON.parse(localStorage.getItem("cartItems") || "[]");
    const ex = cart.find(i => i._id === laptop._id);
    if (isMarketplace && ex) { alert("This second-hand laptop is already in your cart."); return; }
    if (!ex) cart.push({ ...laptop, quantity: 1 }); else ex.quantity += 1;
    localStorage.setItem("cartItems", JSON.stringify(cart));
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const getImageUrl = (img) => {
    if (!img) return null;
    if (img.startsWith('http://') || img.startsWith('https://')) return img;
    if (img.startsWith('/uploads/')) return `${BACKEND_URL}${img}`;
    if (img.startsWith('uploads/')) return `${BACKEND_URL}/${img}`;
    return `${BACKEND_URL}/${img}`;
  };

  const getAllImages = () => {
    if (!laptop) return [];
    const imgs = [];
    if (laptop.videoUrl) imgs.push({ type: 'video', url: laptop.videoUrl });
    if (laptop.images?.length > 0) laptop.images.forEach(img => imgs.push({ type: 'image', url: img }));
    else if (laptop.imageUrl) imgs.push({ type: 'image', url: laptop.imageUrl });
    return imgs;
  };

  const getDisplayImageUrl = (imgObj) => {
    if (imgObj.type === 'video') {
      if (imgObj.url.includes('youtube.com') || imgObj.url.includes('youtu.be')) {
        const vid = imgObj.url.includes('youtu.be') ? imgObj.url.split('/').pop() : imgObj.url.split('v=')[1]?.split('&')[0];
        return `https://img.youtube.com/vi/${vid}/maxresdefault.jpg`;
      }
      return null;
    }
    return getImageUrl(imgObj.url);
  };

  const allImages = laptop ? getAllImages() : [];
  const isActiveVideo = allImages[activeImageIndex]?.type === 'video';
  const mainImageUrl = allImages.length > 0 && !isActiveVideo ? getDisplayImageUrl(allImages[activeImageIndex]) : null;

  const nextImage = () => setActiveImageIndex(prev => (prev + 1) % allImages.length);
  const prevImage = () => setActiveImageIndex(prev => (prev - 1 + allImages.length) % allImages.length);

  if (loading) return (
    <div className="ld-page"><div className="ld-loading"><div className="ld-loader"><div /><div /><div /></div><p>Loading laptop details...</p></div></div>
  );

  if (!laptop) return (
    <div className="ld-page"><div className="ld-error"><h2>Laptop not found</h2><motion.button onClick={() => navigate(-1)} whileHover={{ scale: 1.05 }}><FiArrowLeft /> Go Back</motion.button></div></div>
  );

  const features = isMarketplace
    ? [{ icon: <FiCheck />, text: "Verified by Lapstore", color: "#10b981" }, { icon: "🔍", text: "Physically Inspected", color: "#3b82f6" }, { icon: <FiPhone />, text: "24/7 Support", color: "#8b5cf6" }, { icon: "⚠️", text: "No Warranty (Second Hand)", color: "#f59e0b" }]
    : [{ icon: <FiTruck />, text: "Free Shipping", color: "#10b981" }, { icon: <FiShield />, text: "1 Year Warranty", color: "#3b82f6" }, { icon: <FiRotateCcw />, text: "Easy Returns", color: "#8b5cf6" }, { icon: <FiPhone />, text: "24/7 Support", color: "#f59e0b" }];

  return (
    <div className="ld-page">
      {/* NAV */}
      <nav className="ld-nav">
        <Link to="/" className="ld-nav-logo"><div className="ld-logo-icon"><FiMonitor /></div><span>Lap<span className="ld-accent">Store</span></span></Link>
        <motion.button className="ld-back-btn" onClick={() => navigate(-1)} whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}>
          <FiArrowLeft /> Back to Results
        </motion.button>
      </nav>

      {/* MAIN */}
      <main className="ld-main">
        {/* BREADCRUMB */}
        <div className="ld-breadcrumb">
          <Link to="/">Home</Link>
          <FiChevronRight />
          <Link to={isMarketplace ? "/marketplace" : "/shop-laptops"}>{isMarketplace ? "Marketplace" : "Shop"}</Link>
          <FiChevronRight />
          <span>{laptop.model}</span>
        </div>

        <div className="ld-product">
          {/* LEFT — Image Gallery */}
          <motion.div className="ld-gallery" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <div className="ld-main-image-wrap">
              {isActiveVideo ? (
                <div className="ld-video-container">
                  <iframe src={allImages[activeImageIndex].url.replace('watch?v=', 'embed/')} title="Product Video" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                </div>
              ) : mainImageUrl ? (
                <div className={`ld-image-container ${isZoomed ? 'ld-zoomed' : ''}`} onMouseEnter={() => setIsZoomed(true)} onMouseLeave={() => setIsZoomed(false)}>
                  <img src={mainImageUrl} alt={laptop.model} />
                </div>
              ) : (
                <div className="ld-placeholder"><span>💻</span></div>
              )}

              {allImages.length > 1 && (
                <>
                  <button className="ld-arrow ld-arrow-left" onClick={prevImage}><FiChevronLeft /></button>
                  <button className="ld-arrow ld-arrow-right" onClick={nextImage}><FiChevronRight /></button>
                  <div className="ld-image-counter">{activeImageIndex + 1} / {allImages.length}</div>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="ld-thumbnails">
                {allImages.map((img, i) => (
                  <motion.div key={i} className={`ld-thumb ${i === activeImageIndex ? 'ld-thumb-active' : ''}`} onClick={() => setActiveImageIndex(i)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    {img.type === 'video' ? (
                      <div className="ld-thumb-video"><span>▶</span></div>
                    ) : (
                      <img src={getDisplayImageUrl(img)} alt={`View ${i + 1}`} />
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          {/* RIGHT — Info */}
          <motion.div className="ld-info" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
            <span className="ld-brand-badge">{laptop.brand}</span>
            <h1>{laptop.model}</h1>

            {/* Marketplace badges */}
            {isMarketplace && (
              <div className="ld-market-badges">
                <span className="ld-badge ld-badge-blue">🔄 Second Hand</span>
                <span className="ld-badge ld-badge-green">✓ Verified</span>
                {laptop.condition && <span className="ld-badge ld-badge-amber">Condition: {laptop.condition}</span>}
              </div>
            )}

            {/* Price */}
            <div className="ld-price-section">
              <span className="ld-price-label">Price</span>
              <span className="ld-price">₹{laptop.price?.toLocaleString()}</span>
            </div>

            {/* Specs */}
            <div className="ld-specs-section">
              <h3>Specifications</h3>
              <div className="ld-specs-grid">
                {[{ icon: "🖥️", title: "Processor" }, { icon: "💾", title: "Memory" }, { icon: "💿", title: "Storage" }, { icon: "🎨", title: "Display" }].map((s, i) => (
                  <div key={i} className="ld-spec-card">
                    <span className="ld-spec-emoji">{s.icon}</span>
                    <span className="ld-spec-title">{s.title}</span>
                  </div>
                ))}
              </div>
              <div className="ld-full-specs">
                <h4>Full Specifications</h4>
                <p>{laptop.specs}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="ld-actions">
              <motion.button className={`ld-add-cart ${addedToCart ? 'ld-cart-added' : ''}`} onClick={addToCart} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                {addedToCart ? <><FiCheck /> Added to Cart!</> : <><FiShoppingCart /> Add to Cart</>}
              </motion.button>
              <motion.button className="ld-continue" onClick={() => navigate(isMarketplace ? "/marketplace" : "/shop-laptops")} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Continue Shopping <FiChevronRight />
              </motion.button>
            </div>

            {/* Features */}
            <div className="ld-features">
              {features.map((f, i) => (
                <div key={i} className="ld-feature">
                  <span className="ld-feature-icon" style={{ background: `${f.color}15`, color: f.color }}>{f.icon}</span>
                  <span>{f.text}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default LaptopDetails;
