import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../config/api";
import "./Apple.css";

const Apple = () => {
  const navigate = useNavigate();
  const [laptops, setLaptops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [addedToCart, setAddedToCart] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    fetchLaptops();
    checkLoginStatus();
  }, []);

  const checkLoginStatus = () => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (token && userStr) {
      setIsLoggedIn(true);
    } else {
      setIsLoggedIn(false);
    }
  };

  const fetchLaptops = async () => {
    try {
      console.log('🔍 Fetching Apple laptops...');
      const response = await api.get("/laptops/brand/apple");
      console.log('📥 Apple laptops response:', response.data);
      setLaptops(response.data);
      setLoading(false);
    } catch (error) {
      console.error("❌ Error fetching laptops:", error);
      setLoading(false);
    }
  };

  const filteredLaptops = laptops.filter((laptop) =>
    laptop.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
    laptop.specs.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = (laptop) => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    
    if (!token || !userStr) {
      alert("Please login first to add items to cart!");
      navigate("/login");
      return;
    }
    
    const existingCart = JSON.parse(localStorage.getItem("cartItems") || "[]");
    const existingItem = existingCart.find(item => item._id === laptop._id);
    
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      existingCart.push({ ...laptop, quantity: 1 });
    }
    
    localStorage.setItem("cartItems", JSON.stringify(existingCart));
    setAddedToCart(laptop._id);
    setTimeout(() => setAddedToCart(null), 2000);
  };

  if (loading) {
    return (
      <div className="apple-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading Apple laptops...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="apple-page">
      
      <header className="header">
        <div className="header-container">
          <div className="logo">
            <span className="logo-icon">💻</span>
            <Link to="/" className="logo-text-link">
              <span className="logo-text">Lapstore</span>
            </Link>
          </div>
          <nav className="nav-menu">
            <Link to="/" className="nav-link">Home</Link>
            {isLoggedIn ? (
              <Link to="/cart" className="cart-btn">Cart</Link>
            ) : (
              <Link to="/login" className="login-btn">Login</Link>
            )}
          </nav>
        </div>
      </header>

      
      <div className="apple-content">
        <div className="container">
          
          <div className="title-search-row">
            <h1 className="apple-title">Apple <span>Laptops</span></h1>
            <div className="search-container">
              <input
                type="text"
                placeholder="Search Apple laptops..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
            </div>
          </div>

          {filteredLaptops.length === 0 ? (
            <div className="no-results">
              <p>No Apple laptops found matching your search.</p>
            </div>
          ) : (
            <div className="models-grid">
              {filteredLaptops.map((laptop) => (
                <div key={laptop._id} className="model-card">
                  <div className="model-image-container">
                    {laptop.imageUrl ? (
                      <img 
                        src={laptop.imageUrl.startsWith('http') 
                          ? laptop.imageUrl 
                          : `http://localhost:5000${laptop.imageUrl}`} 
                        alt={laptop.model}
                        className="model-image"
                      />
                    ) : (
                      <div className="model-image">💻</div>
                    )}
                  </div>
                  <div className="model-info">
                    <h3 className="model-name">{laptop.model}</h3>
                    <p className="model-specs">{laptop.specs}</p>
                    <p className="model-price">₹{laptop.price?.toLocaleString()}</p>
                    <div className="button-group">
                      <button 
                        className="view-btn"
                        onClick={() => navigate(`/laptop/${laptop._id}`)}
                      >
                        View
                      </button>
                      <button 
                        className={`add-to-cart-btn ${addedToCart === laptop._id ? 'added' : ''}`}
                        onClick={() => addToCart(laptop)}
                      >
                        {addedToCart === laptop._id ? 'Added!' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <h3>Services</h3>
              <ul>
                <li>Sell Laptop</li>
                <li>Repair Laptop</li>
                <li>Buy Refurbished</li>
              </ul>
            </div>
            <div className="footer-section">
              <h3>Company</h3>
              <ul>
                <li>About Us</li>
                <li>Careers</li>
                <li>Contact Us</li>
              </ul>
            </div>
            <div className="footer-section">
              <h3>Support</h3>
              <ul>
                <li>FAQ</li>
                <li>Warranty Policy</li>
                <li>Terms & Conditions</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2025 LaptopRepair. All rights reserved.</p>
            <p>Support: support@laptoprepair.com | Phone: 8976036713</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Apple;
