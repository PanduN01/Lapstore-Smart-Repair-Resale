import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiCheck, FiShoppingCart } from "react-icons/fi";
import api from '../config/api';
import "./Checkout.css";

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const Checkout = () => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const navigate = useNavigate();
  
  // Address form state
  const [address, setAddress] = useState({
    fullName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pinCode: "",
    phone: ""
  });

  useEffect(() => {
    loadCartItems();
    loadRazorpayScript();
  }, []);

  const loadCartItems = () => {
    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      setCartItems(JSON.parse(savedCart));
    }
    setLoading(false);
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const handleContinueShopping = () => {
    navigate("/");
  };

  const handleAddressChange = (e) => {
    setAddress({
      ...address,
      [e.target.name]: e.target.value
    });
  };

  const validateForm = () => {
    if (!address.fullName.trim()) {
      alert("Please enter your full name");
      return false;
    }
    if (!address.addressLine1.trim()) {
      alert("Please enter your address");
      return false;
    }
    if (!address.city.trim()) {
      alert("Please enter your city");
      return false;
    }
    if (!address.state.trim()) {
      alert("Please enter your state");
      return false;
    }
    if (!address.pinCode.trim()) {
      alert("Please enter your PIN code");
      return false;
    }
    if (!address.phone.trim()) {
      alert("Please enter your phone number or email");
      return false;
    }
    // Validate either phone or email
    const phoneRegex = /^[0-9]{10}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValidPhone = phoneRegex.test(address.phone.trim());
    const isValidEmail = emailRegex.test(address.phone.trim());
    
    if (!isValidPhone && !isValidEmail) {
      alert("Please enter a valid 10-digit phone number or email address");
      return false;
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) return;

    setPlacingOrder(true);
    try {
      const userStr = localStorage.getItem("user");
      let customerEmail = "";
      if (userStr) {
        const userData = JSON.parse(userStr);
        customerEmail = userData.email || "";
      }

      const phoneRegex = /^[0-9]{10}$/;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const isEmail = emailRegex.test(address.phone.trim());
      const isPhone = phoneRegex.test(address.phone.trim());

      const finalCustomerEmail = customerEmail || (isEmail ? address.phone.trim() : (isPhone ? `${address.phone.trim()}@placeholder.com` : ""));

      const totalAmount = calculateTotal();

      // Create Razorpay order
      const orderResponse = await api.post("/payment/create-order", {
        amount: totalAmount,
        currency: 'INR',
        receipt: `order_${Date.now()}`
      });

      const options = {
        key: 'rzp_test_STDj8HFsqnEXsI',
        amount: orderResponse.data.amount,
        currency: orderResponse.data.currency,
        name: 'Lapstore',
        description: 'Laptop Purchase',
        order_id: orderResponse.data.id,
        handler: async function (response) {
          try {
            // Verify payment
            await api.post("/payment/verify-payment", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            // Save order to backend
            const orderData = {
              customerName: address.fullName,
              customerEmail: finalCustomerEmail,
              address: address,
              items: cartItems.map(item => ({
                laptopId: item._id,
                model: item.model,
                brand: item.brand,
                specs: item.specs,
                price: item.price,
                quantity: item.quantity,
                imageUrl: item.imageUrl
              })),
              totalAmount: totalAmount,
              contactPhone: isPhone ? address.phone.trim() : "",
              contactEmail: isEmail ? address.phone.trim() : customerEmail,
              paymentMethod: 'Razorpay',
              paymentId: response.razorpay_payment_id
            };

            await api.post("/orders", orderData);

            alert("Payment successful! Order placed successfully.");
            localStorage.removeItem("cartItems");
            navigate("/dashboard");
          } catch (error) {
            console.error("Error saving order:", error);
            alert("Payment successful but order saving failed. Please contact support.");
          }
        },
        prefill: {
          name: address.fullName,
          email: finalCustomerEmail,
          contact: isPhone ? address.phone.trim() : ''
        },
        theme: {
          color: '#3b82f6'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        alert('Payment failed: ' + response.error.description);
      });
      rzp.open();
    } catch (error) {
      console.error("Error placing order:", error);
      alert("Failed to initiate payment. Please try again.");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="checkout-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading checkout...</p>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="checkout-page">
        <div className="empty-checkout">
          <div className="empty-checkout-icon">
            <FiShoppingCart />
          </div>
          <h2>Your cart is empty</h2>
          <p>Add some items to your cart before proceeding to checkout.</p>
          <button className="continue-shopping-btn" onClick={handleContinueShopping}>
            <FiArrowLeft />
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      {/* Header */}
      <header className="header">
        <div className="header-container">
          <div className="logo">
            <Link to="/" className="logo-text-link">
              <span className="logo-icon">💻</span>
              <span className="logo-text">Lapstore</span>
            </Link>
          </div>
          <nav className="nav-menu">
            <Link to="/" className="nav-link">Home</Link>
            <Link to="/cart" className="nav-link">Cart</Link>
          </nav>
        </div>
      </header>

      <div className="checkout-content">
        <div className="container">
          {/* Checkout Title */}
          <div className="checkout-title-section">
            <h1 className="checkout-title">
              <FiCheck className="checkout-title-icon" />
              Secure <span>Checkout</span>
            </h1>
          </div>

          <div className="checkout-container">
            {/* Product Details Section */}
            <div className="products-section">
              <h2 className="section-title">Order Summary ({cartItems.length} item{cartItems.length > 1 ? 's' : ''})</h2>
              
              {cartItems.map((item, index) => (
                <div key={item._id} className="product-detail-card">
                  <div className="product-image-section">
                    <div className="product-large-image">
                      {item.imageUrl ? (
                        <img 
                          src={item.imageUrl.startsWith('http') 
                            ? item.imageUrl 
                            : `http://localhost:5000${item.imageUrl}`} 
                          alt={item.model}
                        />
                      ) : (
                        <span className="product-image-placeholder">💻</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="product-info-section">
                    <div className="product-brand-badge">{item.brand}</div>
                    <h3 className="product-model">{item.model}</h3>
                    
                    <div className="product-specs-detail">
                      <h4>Specifications:</h4>
                      <ul>
                        {item.specs && item.specs.split(',').map((spec, i) => (
                          <li key={i}>{spec.trim()}</li>
                        ))}
                      </ul>
                    </div>
                    
                    <div className="product-price-detail">
                      <span className="price-label">Price:</span>
                      <span className="price-value">₹{item.price?.toLocaleString()}</span>
                    </div>
                    
                    <div className="product-quantity-detail">
                      <span className="quantity-label">Quantity:</span>
                      <span className="quantity-value">{item.quantity}</span>
                    </div>
                    
                    <div className="product-total-detail">
                      <span className="total-label">Subtotal:</span>
                      <span className="total-value">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary Section */}
            <div className="order-summary-section">
              <div className="summary-card">
                <h2 className="summary-title">Order Total</h2>
                
                <div className="summary-details">
                  <div className="summary-row">
                    <span>Subtotal ({cartItems.length} items)</span>
                    <span>₹{calculateTotal().toLocaleString()}</span>
                  </div>
                  <div className="summary-row">
                    <span>Shipping</span>
                    <span className="free-shipping">Free</span>
                  </div>
                  <div className="summary-row">
                    <span>Tax</span>
                    <span>₹0</span>
                  </div>
                  <div className="summary-divider"></div>
                  <div className="summary-row total-row">
                    <span>Total</span>
                    <span>₹{calculateTotal().toLocaleString()}</span>
                  </div>
                </div>

                <div className="delivery-address">
                  <h3>Delivery Address</h3>
                  <div className="address-form">
                    <input 
                      type="text" 
                      name="fullName"
                      placeholder="Full Name" 
                      className="address-input" 
                      value={address.fullName}
                      onChange={handleAddressChange}
                    />
                    <input 
                      type="text" 
                      name="addressLine1"
                      placeholder="Address Line 1" 
                      className="address-input" 
                      value={address.addressLine1}
                      onChange={handleAddressChange}
                    />
                    <input 
                      type="text" 
                      name="addressLine2"
                      placeholder="Address Line 2 (Optional)" 
                      className="address-input" 
                      value={address.addressLine2}
                      onChange={handleAddressChange}
                    />
                    <div className="address-row">
                      <input 
                        type="text" 
                        name="city"
                        placeholder="City" 
                        className="address-input" 
                        value={address.city}
                        onChange={handleAddressChange}
                      />
                      <input 
                        type="text" 
                        name="state"
                        placeholder="State" 
                        className="address-input" 
                        value={address.state}
                        onChange={handleAddressChange}
                      />
                    </div>
                    <div className="address-row">
                      <input 
                        type="text" 
                        name="pinCode"
                        placeholder="PIN Code" 
                        className="address-input" 
                        value={address.pinCode}
                        onChange={handleAddressChange}
                      />
                      <input 
                        type="text" 
                        name="phone"
                        placeholder="Phone / Email" 
                        className="address-input" 
                        value={address.phone}
                        onChange={handleAddressChange}
                      />
                    </div>
                  </div>
                </div>

                <button 
                  className="place-order-btn" 
                  onClick={handlePlaceOrder}
                  disabled={placingOrder}
                >
                  {placingOrder ? "Placing Order..." : "Place Order"}
                </button>
                
                <button className="back-to-cart-btn" onClick={() => navigate("/cart")}>
                  <FiArrowLeft />
                  Back to Cart
                </button>

                <div className="secure-checkout-note">
                  <FiCheck className="secure-icon" />
                  <span>Secure checkout. Your data is protected.</span>
                </div>
              </div>
            </div>
          </div>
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

export default Checkout;
