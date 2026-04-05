import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiShoppingCart, FiTrash2, FiArrowLeft, FiMonitor } from "react-icons/fi";
import "./Cart.css";

const Cart = () => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadCartItems();
  }, []);

  const loadCartItems = () => {
    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      setCartItems(JSON.parse(savedCart));
    }
    setLoading(false);
  };

  const removeFromCart = (laptopId) => {
    const updatedCart = cartItems.filter((item) => item._id !== laptopId);
    setCartItems(updatedCart);
    localStorage.setItem("cartItems", JSON.stringify(updatedCart));
  };

  const updateQuantity = (laptopId, change) => {
    const updatedCart = cartItems.map((item) => {
      if (item._id === laptopId) {
        const newQuantity = item.quantity + change;
        return { ...item, quantity: newQuantity > 0 ? newQuantity : 1 };
      }
      return item;
    });
    setCartItems(updatedCart);
    localStorage.setItem("cartItems", JSON.stringify(updatedCart));
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem("cartItems");
  };

  const handleContinueShopping = () => {
    navigate("/");
  };

  if (loading) {
    return (
      <div className="cart-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading cart...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      {/* Header */}
      <header className="header">
        <div className="header-container">
          <div className="logo">
            <Link to="/" className="logo-text-link">
              <FiMonitor className="logo-icon" />
              <span className="logo-text">Lapstore</span>
            </Link>
          </div>
          <nav className="nav-menu">
            <Link to="/" className="nav-link">Home</Link>
            <Link to="/login" className="nav-link">Login</Link>
          </nav>
        </div>
      </header>

      <div className="cart-content">
        <div className="container">
          {/* Cart Title */}
          <div className="cart-title-section">
            <h1 className="cart-title">
              <FiShoppingCart className="cart-title-icon" />
              Shopping <span>Cart</span>
            </h1>
            {cartItems.length > 0 && (
              <button className="clear-cart-btn" onClick={clearCart}>
                Clear Cart
              </button>
            )}
          </div>

          {cartItems.length === 0 ? (
            /* Empty Cart */
            <div className="empty-cart">
              <div className="empty-cart-icon">
                <FiShoppingCart />
              </div>
              <h2>Your cart is empty</h2>
              <p>Looks like you haven't added any laptops to your cart yet.</p>
              <button className="continue-shopping-btn" onClick={handleContinueShopping}>
                <FiArrowLeft />
                Continue Shopping
              </button>
            </div>
          ) : (
            /* Cart Items */
            <div className="cart-container">
              <div className="cart-items-section">
                <div className="cart-header">
                  <span className="header-product">Product</span>
                  <span className="header-price">Price</span>
                  <span className="header-quantity">Quantity</span>
                  <span className="header-total">Total</span>
                  <span className="header-action">Action</span>
                </div>

                {cartItems.map((item) => (
                  <div key={item._id} className="cart-item">
                    <div className="item-product">
                      <div className="item-image">
                        {item.imageUrl ? (
                          <img 
                            src={item.imageUrl.startsWith('http') 
                              ? item.imageUrl 
                              : `http://localhost:5000${item.imageUrl}`} 
                            alt={item.model}
                          />
                        ) : (
                          <span className="item-image-placeholder">💻</span>
                        )}
                      </div>
                      <div className="item-details">
                        <h3 className="item-name">{item.model}</h3>
                        <p className="item-specs">{item.specs}</p>
                        <p className="item-brand">{item.brand}</p>
                        {item.customOfferId && (
                          <span style={{ fontSize: '11px', fontWeight: 700, background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginTop: '4px' }}>
                            🤝 Negotiated Price (was ₹{item.originalPrice?.toLocaleString()})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="item-price">
                      ₹{item.price?.toLocaleString()}
                    </div>
                    <div className="item-quantity">
                      <button 
                        className="qty-btn" 
                        onClick={() => updateQuantity(item._id, -1)}
                        disabled={item.quantity <= 1}
                      >
                        -
                      </button>
                      <span className="qty-value">{item.quantity}</span>
                      <button 
                        className="qty-btn" 
                        onClick={() => updateQuantity(item._id, 1)}
                        disabled={item.source === 'user_sell'}
                        title={item.source === 'user_sell' ? 'Second-hand laptops are single units' : ''}
                      >
                        +
                      </button>
                    </div>
                    <div className="item-total">
                      ₹{(item.price * item.quantity).toLocaleString()}
                    </div>
                    <div className="item-action">
                      <button 
                        className="remove-btn" 
                        onClick={() => removeFromCart(item._id)}
                        title="Remove from cart"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cart Summary */}
              <div className="cart-summary">
                <h2 className="summary-title">Order Summary</h2>
                <div className="summary-row">
                  <span>Subtotal ({cartItems.length} items)</span>
                  <span>₹{calculateTotal().toLocaleString()}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span className="shipping-free">Free</span>
                </div>
                <div className="summary-divider"></div>
                <div className="summary-row total-row">
                  <span>Total</span>
                  <span>₹{calculateTotal().toLocaleString()}</span>
                </div>
                <button className="checkout-btn" onClick={() => navigate("/checkout")}>
                  Proceed to Checkout
                </button>
                <button className="continue-btn" onClick={handleContinueShopping}>
                  <FiArrowLeft />
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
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

export default Cart;
