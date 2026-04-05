import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiMonitor, FiTool, FiUser, FiShoppingCart, FiLogOut, FiSettings, FiSearch, FiStar, FiShield, FiClock, FiCheck, FiChevronRight } from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaTwitter } from "react-icons/fa";
import { HiChip } from "react-icons/hi";
import { motion, AnimatePresence } from "framer-motion";
import ThemeSelector from "../components/ThemeSelector";
import { useTheme } from "../context/ThemeContext";
import api from "../config/api";
import "./Home.css";

/* ─── Typing effect phrases ─── */
const HERO_PHRASES = [
  "Buy Premium Laptops",
  "Sell Your Old Device",
  "Book Expert Repairs",
  "AI-Powered Diagnostics",
];

/* ─── Brand data ─── */
const BRANDS = [
  { name: "Apple", color: "#a8a8a8", letter: "" },
  { name: "Lenovo", color: "#e2001a", letter: "L" },
  { name: "Dell", color: "#007db8", letter: "D" },
  { name: "HP", color: "#0096d6", letter: "HP" },
  { name: "Acer", color: "#83b81a", letter: "A" },
  { name: "Asus", color: "#00539b", letter: "A" },
  { name: "MSI", color: "#e4002b", letter: "M" },
  { name: "Samsung", color: "#1428a0", letter: "S" },
];

/* ─── Stats data ─── */
const STATS = [
  { value: 2, suffix: "+", label: "Laptops Sold", icon: <FiShoppingCart /> },
  { value: 3, suffix: "%", label: "Happy Customers", icon: <FiStar /> },
  { value: 3, suffix: "+", label: "Expert Technicians", icon: <FiTool /> },
  { value: 24, suffix: "/7", label: "Customer Support", icon: <FiClock /> },
];



/* ─── Animated counter hook ─── */
const useCounter = (end, duration = 2000, shouldStart = false) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!shouldStart) return;
    let start = 0;
    const step = end / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [end, duration, shouldStart]);
  return count;
};

/* ─── Typing effect hook ─── */
const useTypingEffect = (phrases, typeSpeed = 80, deleteSpeed = 40, pauseTime = 2000) => {
  const [display, setDisplay] = useState("");
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = phrases[phraseIdx];
    let timeout;

    if (!isDeleting && charIdx < current.length) {
      timeout = setTimeout(() => {
        setDisplay(current.substring(0, charIdx + 1));
        setCharIdx(charIdx + 1);
      }, typeSpeed);
    } else if (!isDeleting && charIdx === current.length) {
      timeout = setTimeout(() => setIsDeleting(true), pauseTime);
    } else if (isDeleting && charIdx > 0) {
      timeout = setTimeout(() => {
        setDisplay(current.substring(0, charIdx - 1));
        setCharIdx(charIdx - 1);
      }, deleteSpeed);
    } else if (isDeleting && charIdx === 0) {
      setIsDeleting(false);
      setPhraseIdx((phraseIdx + 1) % phrases.length);
    }

    return () => clearTimeout(timeout);
  }, [charIdx, isDeleting, phraseIdx, phrases, typeSpeed, deleteSpeed, pauseTime]);

  return display;
};

/* ──────────────────────────────────────────
   HOME COMPONENT
   ────────────────────────────────────────── */
const Home = () => {
  const navigate = useNavigate();
  const { canShowThemeSelector } = useTheme();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [showThemeButton, setShowThemeButton] = useState(false);
  const [marketplaceLaptops, setMarketplaceLaptops] = useState([]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [bannerImgIndex, setBannerImgIndex] = useState(0);
  const [reviews, setReviews] = useState([]);
  const dropdownRef = useRef(null);
  const statsRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);

  const typedText = useTypingEffect(HERO_PHRASES);

  // Parallax removed for performance — static hero instead

  useEffect(() => {
    const timer = setTimeout(() => {
      api.get("/marketplace/laptops?limit=6")
        .then(res => setMarketplaceLaptops(res.data.laptops || []))
        .catch(() => { });
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  /* ─── Fetch real reviews ─── */
  useEffect(() => {
    api.get("/reviews/approved")
      .then(res => setReviews(res.data || []))
      .catch(() => { });
  }, []);

  /* ─── Banner auto-rotate (switch laptop every 5s) ─── */
  useEffect(() => {
    if (marketplaceLaptops.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex(prev => (prev + 1) % marketplaceLaptops.length);
      setBannerImgIndex(0);
    }, 5000);
    return () => clearInterval(timer);
  }, [marketplaceLaptops]);

  /* ─── Rotate images within current banner laptop every 2.5s ─── */
  useEffect(() => {
    const laptop = marketplaceLaptops[bannerIndex];
    if (!laptop || !laptop.images || laptop.images.length <= 1) return;
    const timer = setInterval(() => {
      setBannerImgIndex(prev => (prev + 1) % laptop.images.length);
    }, 2500);
    return () => clearInterval(timer);
  }, [bannerIndex, marketplaceLaptops]);

  /* ─── Navbar glass on scroll ─── */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const els = document.querySelectorAll(".reveal");
      if (!els.length) return;
      const obs = new IntersectionObserver(
        (entries) => entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add("revealed");
            obs.unobserve(e.target);
          }
        }),
        { threshold: 0.08, rootMargin: "80px" }
      );
      els.forEach(el => obs.observe(el));
      return () => obs.disconnect();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  /* ─── Stats counter trigger ─── */
  useEffect(() => {
    if (!statsRef.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStatsVisible(true); },
      { threshold: 0.3 }
    );
    obs.observe(statsRef.current);
    return () => obs.disconnect();
  }, []);

  /* ─── Auth check ─── */
  useEffect(() => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (token && userStr) {
      try {
        const userData = JSON.parse(userStr);
        setIsLoggedIn(true);
        setUserName(userData.name || "User");
        setShowThemeButton(canShowThemeSelector());
      } catch (err) {
        console.error("Error parsing user data:", err);
      }
    } else {
      setShowThemeButton(false);
    }
  }, [canShowThemeSelector]);

  /* ─── Close dropdown on outside click ─── */
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    setShowDropdown(false);
    navigate("/");
  };

  const handleDashboardClick = () => {
    setShowDropdown(false);
    navigate("/dashboard");
  };

  const handleThemeClick = () => {
    setShowDropdown(false);
    setShowThemeSelector(true);
  };

  /* ─── Animated stat values ─── */
  const stat0 = useCounter(STATS[0].value, 2000, statsVisible);
  const stat1 = useCounter(STATS[1].value, 2000, statsVisible);
  const stat2 = useCounter(STATS[2].value, 2000, statsVisible);
  const stat3 = useCounter(STATS[3].value, 2000, statsVisible);
  const statValues = [stat0, stat1, stat2, stat3];

  /* ─── Testimonial carousel state ─── */
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const nextTestimonial = useCallback(() => {
    if (reviews.length === 0) return;
    setCurrentTestimonial(prev => (prev + 1) % reviews.length);
  }, [reviews]);

  useEffect(() => {
    if (reviews.length <= 1) return;
    const timer = setInterval(nextTestimonial, 4000);
    return () => clearInterval(timer);
  }, [nextTestimonial, reviews]);

  return (
    <div className="home">
      <ThemeSelector isOpen={showThemeSelector} onClose={() => setShowThemeSelector(false)} />

      {/* ═══════════ NAVBAR ═══════════ */}
      <nav className={`navbar${scrolled ? " navbar-glass" : ""}`}>
        <div className="logo-container">
          <FiMonitor className="logo-icon" />
          <h2 className="logo">Lapstore</h2>
        </div>

        <div className="nav-links">
          <Link to="/shop-laptops">Products</Link>
          <Link to="/marketplace">Second Hand</Link>
          <Link to="/book-repair">Repair</Link>
          <Link to="/ai-diagnostics">Diagnostics</Link>
          <Link to="/sell-laptop">Sell Laptop</Link>
        </div>

        {isLoggedIn ? (
          <div className="user-actions">
            <div className="user-dropdown" ref={dropdownRef}>
              <button className="user-btn" onClick={() => setShowDropdown(!showDropdown)}>
                <FiUser className="user-icon" />
                {userName}
                <span className="dropdown-arrow">▼</span>
              </button>
              {showDropdown && (
                <div className="dropdown-menu">
                  <button className="dropdown-item" onClick={handleDashboardClick}>
                    <FiUser className="dropdown-icon" />Dashboard
                  </button>
                  <button className="dropdown-item" onClick={() => { setShowDropdown(false); navigate('/my-sell-requests'); }}>
                    <FiShoppingCart className="dropdown-icon" />My Sell Requests
                  </button>
                  {showThemeButton && (
                    <button className="dropdown-item" onClick={handleThemeClick}>
                      <FiSettings className="dropdown-icon" />Change Theme
                    </button>
                  )}
                  <div className="dropdown-divider"></div>
                  <button className="dropdown-item logout" onClick={handleLogout}>
                    <FiLogOut className="dropdown-icon" />Logout
                  </button>
                </div>
              )}
            </div>
            <button className="cart-btn" onClick={() => navigate("/cart")}>
              <FiShoppingCart className="cart-icon" />Cart
            </button>
          </div>
        ) : (
          <div className="auth-actions">
            <Link to="/login" className="login-btn">
              <FiArrowRight className="login-arrow" />Login
            </Link>
          </div>
        )}
      </nav>


      {/* ═══════════ HERO SECTION ═══════════ */}
      <section className="hero">
        {/* Animated mesh gradient background */}
        <div className="hero-mesh"></div>

        {/* Floating grid dots */}
        <div className="hero-grid-dots"></div>

        {/* Animated glow orbs */}
        <div className="hero-orb orb-1" />
        <div className="hero-orb orb-2" />
        <div className="hero-orb orb-3" />

        {/* Floating brand bubbles */}
        <div className="hero-bubbles">
          {BRANDS.map((b, i) => (
            <div
              key={b.name}
              className={`brand-bubble bubble-${i}`}
              style={{ borderColor: b.color, color: b.color, animationDelay: `${i * 0.1}s` }}
            >
              {b.name}
            </div>
          ))}
        </div>

        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-badge reveal revealed">
              <FiShield className="badge-icon" />
              <span>Trusted by 10,000+ customers across India</span>
            </div>

            <h1>
              <span className="hero-title-line">Your One-Stop</span>
              <span className="hero-title-gradient">Laptop Hub</span>
            </h1>

            <div className="hero-typing-wrapper">
              <span className="hero-typing-prefix">We help you </span>
              <span className="hero-typed-text">{typedText}</span>
              <span className="hero-cursor">|</span>
            </div>

            <p className="hero-subtitle">
              Discover premium laptops, expert repair services, and AI-powered diagnostics — all in one seamless platform.
            </p>

            <div className="hero-buttons">
              <button className="primary-btn" onClick={() => navigate("/shop-laptops")}>
                <FiShoppingCart /> Shop Laptops
              </button>
              <button className="secondary-btn" onClick={() => navigate("/book-repair")}>
                <FiTool /> Book a Repair
              </button>
              <button className="tertiary-btn" onClick={() => navigate("/ai-diagnostics")}>
                <FiSearch /> AI Diagnostics
              </button>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="scroll-indicator">
          <div className="scroll-mouse">
            <div className="scroll-dot"></div>
          </div>
          <span>Scroll to explore</span>
        </div>
      </section>

      {/* ═══════════ MARKETPLACE BANNER ═══════════ */}
      {marketplaceLaptops.length > 0 && (() => {
        const laptop = marketplaceLaptops[bannerIndex];
        const imgSrc = laptop.images && laptop.images.length > 0
          ? (laptop.images[bannerImgIndex % laptop.images.length].startsWith('http')
            ? laptop.images[bannerImgIndex % laptop.images.length]
            : `http://localhost:5000${laptop.images[bannerImgIndex % laptop.images.length]}`)
          : null;
        const totalImages = laptop.images ? laptop.images.length : 0;

        return (
          <section className="marketplace-banner-section">
            <div className="marketplace-banner" onClick={() => navigate(`/laptop/${laptop._id}`)}>
              {/* Background glow */}
              <div className="banner-glow banner-glow-1" />
              <div className="banner-glow banner-glow-2" />

              {/* Left side — Info */}
              <div className="banner-info">
                <div className="banner-tag">🔥 Pre-Owned Deal</div>
                <h2 className="banner-laptop-name">{laptop.brand} {laptop.model}</h2>
                <div className="banner-specs-row">
                  {laptop.processor && <span className="banner-spec">{laptop.processor.split(' ').slice(0, 4).join(' ')}</span>}
                  {laptop.ram && <span className="banner-spec">{laptop.ram}</span>}
                  {laptop.storage && <span className="banner-spec">{laptop.storage}</span>}
                </div>
                <span className={`banner-condition condition-${laptop.condition?.toLowerCase()}`}>{laptop.condition} Condition</span>
                <div className="banner-price-row">
                  <span className="banner-price">₹{laptop.price?.toLocaleString()}</span>
                  {laptop.expectedPrice && laptop.expectedPrice > laptop.price && (
                    <span className="banner-original-price">₹{laptop.expectedPrice?.toLocaleString()}</span>
                  )}
                </div>
                <button className="banner-shop-btn" onClick={(e) => { e.stopPropagation(); navigate(`/laptop/${laptop._id}`); }}>
                  View Details <FiArrowRight />
                </button>
              </div>

              {/* Right side — Rotating Image */}
              <div className="banner-image-area">
                <div className="banner-image-glow" />
                {imgSrc ? (
                  <img
                    key={`${bannerIndex}-${bannerImgIndex}`}
                    src={imgSrc}
                    alt={`${laptop.brand} ${laptop.model}`}
                    className="banner-laptop-img"
                  />
                ) : (
                  <div className="banner-img-placeholder"><FiMonitor /></div>
                )}
                {/* Image dots */}
                {totalImages > 1 && (
                  <div className="banner-img-dots">
                    {laptop.images.map((_, i) => (
                      <span
                        key={i}
                        className={`banner-img-dot${i === (bannerImgIndex % totalImages) ? ' active' : ''}`}
                        onClick={(e) => { e.stopPropagation(); setBannerImgIndex(i); }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Nav arrows — only if multiple laptops */}
              {marketplaceLaptops.length > 1 && (
                <>
                  <button className="banner-arrow banner-arrow-left" onClick={(e) => { e.stopPropagation(); setBannerIndex(prev => prev === 0 ? marketplaceLaptops.length - 1 : prev - 1); setBannerImgIndex(0); }}>❮</button>
                  <button className="banner-arrow banner-arrow-right" onClick={(e) => { e.stopPropagation(); setBannerIndex(prev => (prev + 1) % marketplaceLaptops.length); setBannerImgIndex(0); }}>❯</button>
                </>
              )}
            </div>

            {/* Carousel dots — only if multiple laptops */}
            {marketplaceLaptops.length > 1 && (
              <div className="banner-dots">
                {marketplaceLaptops.map((_, i) => (
                  <span
                    key={i}
                    className={`banner-dot${i === bannerIndex ? ' active' : ''}`}
                    onClick={() => { setBannerIndex(i); setBannerImgIndex(0); }}
                  />
                ))}
              </div>
            )}

            <div className="banner-view-all">
              <button className="marketplace-view-all-btn" onClick={() => navigate('/marketplace')}>
                View All Second Hand Laptops <FiArrowRight />
              </button>
            </div>
          </section>
        );
      })()}

      {/* ═══════════ STATS SECTION ═══════════ */}
      <section className="stats-section" ref={statsRef}>
        <div className="stats-grid">
          {STATS.map((stat, i) => (
            <div key={i} className="stat-card reveal">
              <div className="stat-icon-wrap">{stat.icon}</div>
              <div className="stat-number">
                {statValues[i]}<span className="stat-suffix">{stat.suffix}</span>
              </div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════ HOW IT WORKS ═══════════ */}
      <section className="how-it-works">
        <h2 className="section-title reveal">
          How It <span className="gradient-text">Works</span>
        </h2>
        <p className="section-subtitle reveal">Get started in just 3 simple steps</p>

        <div className="steps-grid">
          {[
            { step: "01", title: "Choose a Service", desc: "Browse laptops, book a repair, or run AI diagnostics", icon: <FiSearch /> },
            { step: "02", title: "Book Online", desc: "Easy checkout, secure payment with Razorpay integration", icon: <FiShoppingCart /> },
            { step: "03", title: "Get It Done", desc: "Fast delivery or doorstep repair by certified technicians", icon: <FiCheck /> },
          ].map((item, i) => (
            <React.Fragment key={i}>
              <div className="step-card reveal" style={{ transitionDelay: `${i * 0.1}s` }}>
                <div className="step-number">{item.step}</div>
                <div className="step-icon-wrap">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
              {i < 2 && <div className="step-connector reveal"><FiChevronRight /></div>}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* ═══════════ TOP BRANDS ═══════════ */}
      <section className="brands">
        <h2 className="section-title reveal">
          Top <span className="gradient-text">Brands</span> We Service
        </h2>
        <p className="section-subtitle reveal">Expert repair for all major laptop brands</p>

        <div className="brand-grid">
          {[
            { name: "Apple", slug: "apple", className: "brand-apple" },
            { name: "Lenovo", slug: "lenovo", className: "brand-lenovo" },
            { name: "Dell", slug: "dell", className: "brand-dell" },
            { name: "HP", slug: "hp", className: "brand-hp" },
            { name: "Acer", slug: "acer", className: "brand-acer" },
          ].map((brand, i) => (
            <div key={brand.slug} style={{ transitionDelay: `${i * 0.08}s` }}>
              <Link to={`/laptop-repair/${brand.slug}`}
                className={`brand-card ${brand.className} reveal`}
              >
                {brand.slug === "hp" ? <div className="hp-icon">hp</div> : brand.name}
                <div className="brand-card-glow"></div>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════ SERVICES ═══════════ */}
      <section className="services">
        <h2 className="section-title reveal">
          Our <span className="gradient-text">Services</span>
        </h2>
        <p className="section-subtitle reveal">Everything you need, all in one place</p>

        <div className="service-grid">
          {[
            {
              icon: <FiTool className="service-icon" />,
              title: "Expert Repair Services",
              desc: "Our certified technicians can fix any issue, from broken screens to software problems. Fast, reliable, and affordable.",
              link: "/book-repair",
              color: "#6366f1"
            },
            {
              icon: <HiChip className="service-icon" />,
              title: "AI-Powered Diagnostics",
              desc: "Not sure what's wrong? Use our free AI tool to diagnose common laptop issues and get instant recommendations.",
              link: "/ai-diagnostics-info",
              color: "#8b5cf6"
            },
            {
              icon: <FiShoppingCart className="service-icon" />,
              title: "Buy & Sell Laptops",
              desc: "Browse our curated collection of new and second-hand laptops. Sell your old device with ease and get the best value.",
              link: "/shop-laptops",
              color: "#06b6d4"
            },
          ].map((service, i) => (
            <div key={i} className="service-card reveal" style={{ transitionDelay: `${i * 0.1}s` }}>
              <div className="service-card-accent" style={{ background: service.color }}></div>
              <div className="icon-circle" style={{ background: `${service.color}15`, color: service.color }}>
                {service.icon}
              </div>
              <h3>{service.title}</h3>
              <p>{service.desc}</p>
              <Link to={service.link} className="learn">
                Learn More <FiArrowRight />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════ CUSTOMER REVIEWS ═══════════ */}
      <section className="testimonials">
        <h2 className="section-title reveal">
          What Our <span className="gradient-text">Customers</span> Say
        </h2>
        <p className="section-subtitle reveal">Real reviews from real customers</p>

        {reviews.length > 0 ? (
          <div className="testimonial-carousel">
            <AnimatePresence mode="wait">
              <motion.div className="testimonial-card"
                key={currentTestimonial}
                initial={{ opacity: 0, x: 80 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -80 }}
                transition={{ duration: 0.5 }}
              >
                <div className="testimonial-stars">
                  {Array.from({ length: reviews[currentTestimonial]?.rating || 0 }, (_, i) => (
                    <FiStar key={i} className="star-filled" />
                  ))}
                </div>
                {reviews[currentTestimonial]?.title && (
                  <h4 className="testimonial-title">{reviews[currentTestimonial].title}</h4>
                )}
                <p className="testimonial-text">"{reviews[currentTestimonial]?.text}"</p>
                <div className="testimonial-author">
                  <div className="author-avatar">
                    {reviews[currentTestimonial]?.userName?.charAt(0)}
                  </div>
                  <div>
                    <h4>{reviews[currentTestimonial]?.userName}</h4>
                    <span>{reviews[currentTestimonial]?.serviceType === 'repair' ? '🔧 Repair Service' : reviews[currentTestimonial]?.serviceType === 'purchase' ? '💻 Laptop Purchase' : reviews[currentTestimonial]?.serviceType === 'sell' ? '💰 Sold Laptop' : '⭐ General'}</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="testimonial-dots">
              {reviews.map((_, i) => (
                <button
                  key={i}
                  className={`dot ${i === currentTestimonial ? "active" : ""}`}
                  onClick={() => setCurrentTestimonial(i)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="testimonial-empty">
            <span className="testimonial-empty-icon">⭐</span>
            <p>No reviews yet — be the first to share your experience!</p>
            {isLoggedIn && (
              <button className="primary-btn" onClick={() => navigate('/dashboard')}
                style={{ margin: '16px auto 0', padding: '10px 24px', fontSize: '14px' }}
              >
                Write a Review
              </button>
            )}
          </div>
        )}
      </section>

      {/* ═══════════ CTA BANNER ═══════════ */}
      <section className="cta-section">
        <div className="cta-content reveal">
          <h2>Ready to Get Started?</h2>
          <p>Join thousands of satisfied customers. Buy, sell, or repair your laptop today.</p>
          <div className="cta-buttons">
            <button className="cta-primary"
              onClick={() => navigate(isLoggedIn ? "/dashboard" : "/register")}
            >
              {isLoggedIn ? "Go to Dashboard" : "Create Free Account"} <FiArrowRight />
            </button>
            <button className="cta-secondary"
              onClick={() => navigate("/shop-laptops")}
            >
              Browse Laptops
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="footer reveal">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo-container">
              <FiMonitor className="footer-logo-icon" />
              <h3 className="footer-brand-name">Lapstore</h3>
            </div>
            <p>Your one-stop shop for high-performance laptops and expert repair services.</p>
            <div className="social-icons">
              <a href="https://www.facebook.com/share/189q3D1ixj/" target="_blank" rel="noopener noreferrer" className="social-link"><FaFacebookF /></a>
              <a href="#!" className="social-link"><FaTwitter /></a>
              <a href="https://www.instagram.com/invites/contact/?utm_source=ig_contact_invite&utm_medium=copy_link&utm_content=ek360nb" target="_blank" rel="noopener noreferrer" className="social-link"><FaInstagram /></a>
            </div>
          </div>

          <div className="footer-column">
            <h4>Quick Links</h4>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/privacy">Privacy Policy</Link>
          </div>

          <div className="footer-column">
            <h4>Our Services</h4>
            <Link to="/shop-laptops">Laptop Sales</Link>
            <Link to="/marketplace">Second Hand</Link>
            <Link to="/book-repair">Repair Booking</Link>
            <Link to="/ai-diagnostics-info">AI Diagnostics</Link>
          </div>

          <div className="footer-column">
            <h4>Support</h4>
            <Link to="/contact">Help Center</Link>
            <Link to="/book-repair">Track Repair</Link>
            <Link to="/sell-laptop">Sell Your Laptop</Link>
            <Link to="/ai-diagnostics">Run Diagnostics</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Lapstore. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
