import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft, FiMonitor, FiTool, FiCalendar, FiUser,
  FiMail, FiCreditCard, FiShield, FiCheck, FiAlertCircle,
  FiDollarSign, FiClock
} from 'react-icons/fi';
import api from '../config/api';
import './RepairPayment.css';

const RepairPayment = () => {
  const { repairId } = useParams();
  const navigate = useNavigate();
  const [repair, setRepair] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    fetchRepairDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repairId]);

  const fetchRepairDetails = async () => {
    try {
      const res = await api.get(`/repairs/${repairId}`);
      setRepair(res.data);
    } catch (error) {
      console.error('Error fetching repair:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    setPaying(true);
    try {
      const orderRes = await api.post('/payment/create-order', {
        amount: repair.repairPrice
      });

      const orderId = orderRes.data.id;

      if (orderId.startsWith('order_mock_')) {
        const mockPaymentId = `pay_mock_${Date.now()}`;
        try {
          await api.post('/repair-workflow/user/pay', {
            repairId: repairId,
            paymentMethod: 'COD',
            paymentId: mockPaymentId
          });
          alert('✅ Payment successful!');
          navigate('/dashboard');
        } catch (error) {
          alert('Payment update failed: ' + (error.response?.data?.message || error.message));
        }
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        alert('Razorpay SDK failed to load.');
        setPaying(false);
        return;
      }

      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID || 'rzp_test_STDj8HFsqnEXsI',
        amount: orderRes.data.amount,
        currency: 'INR',
        name: 'Lapstore Repair Payment',
        description: `Payment for ${repair.laptopModel} repair`,
        order_id: orderRes.data.id,
        handler: async (response) => {
          try {
            await api.post('/payment/verify-payment', response);
            await api.post('/repair-workflow/user/pay', {
              repairId: repairId,
              paymentMethod: 'Razorpay',
              paymentId: response.razorpay_payment_id
            });
            alert('✅ Payment successful!');
            navigate('/dashboard');
          } catch (error) {
            alert('Payment failed: ' + (error.response?.data?.message || error.message));
          }
        },
        modal: {
          ondismiss: () => setPaying(false)
        },
        prefill: {
          name: repair.fullName,
          email: repair.email
        },
        theme: { color: '#6366f1' }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();
    } catch (error) {
      alert('Payment failed: ' + (error.response?.data?.message || error.message));
    } finally {
      setPaying(false);
    }
  };

  const formatStatus = (s) => s?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '';

  if (loading) {
    return (
      <div className="rp-loading">
        <div className="rp-spinner"></div>
        <p>Loading payment details...</p>
      </div>
    );
  }

  if (!repair) {
    return (
      <div className="rp-error">
        <div className="rp-error-icon">😕</div>
        <h3>Repair Not Found</h3>
        <p>This repair request could not be found</p>
        <button className="rp-back-btn" onClick={() => navigate('/dashboard')}><FiArrowLeft /> Back to Dashboard</button>
      </div>
    );
  }

  const isPaid = repair.paymentStatus === 'paid';
  const canPay = repair.paymentStatus === 'pending' &&
    (repair.status === 'completed_by_technician' || repair.status === 'Completed') &&
    repair.repairPrice > 0;

  return (
    <div className="rp-page">
      <div className="rp-mesh-bg"></div>

      <div className="rp-container">
        {/* Back Button */}
        <button className="rp-back-btn" onClick={() => navigate('/dashboard')}>
          <FiArrowLeft /> Back to Dashboard
        </button>

        {/* Header */}
        <div className="rp-header rp-fade-in">
          <div className="rp-header-icon">💳</div>
          <h1><span className="rp-title-gradient">Repair Payment</span></h1>
          <p>Complete your payment to finalize the repair service</p>
        </div>

        {/* Repair Details Card */}
        <div className="rp-card rp-fade-in rp-delay-1">
          <h3 className="rp-card-title"><FiMonitor /> Repair Details</h3>
          <div className="rp-detail-grid">
            <div className="rp-detail-item">
              <span className="rp-detail-label"><FiMonitor style={{ marginRight: 4, fontSize: 12 }} /> Laptop Model</span>
              <span className="rp-detail-value">{repair.laptopModel}</span>
            </div>
            <div className="rp-detail-item">
              <span className="rp-detail-label"><FiTool style={{ marginRight: 4, fontSize: 12 }} /> Service Type</span>
              <span className="rp-detail-value">{repair.serviceType}</span>
            </div>
            <div className="rp-detail-item">
              <span className="rp-detail-label"><FiUser style={{ marginRight: 4, fontSize: 12 }} /> Customer</span>
              <span className="rp-detail-value">{repair.fullName}</span>
            </div>
            <div className="rp-detail-item">
              <span className="rp-detail-label"><FiMail style={{ marginRight: 4, fontSize: 12 }} /> Email</span>
              <span className="rp-detail-value">{repair.email}</span>
            </div>
            <div className="rp-detail-item">
              <span className="rp-detail-label"><FiCalendar style={{ marginRight: 4, fontSize: 12 }} /> Date</span>
              <span className="rp-detail-value">{new Date(repair.preferredDate || repair.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>
            <div className="rp-detail-item">
              <span className="rp-detail-label">Repair Status</span>
              <span className={`rp-status-badge ${repair.status === 'completed_by_technician' ? 'completed' : 'pending'}`}>
                {repair.status === 'completed_by_technician' ? '✅ Completed' : formatStatus(repair.status)}
              </span>
            </div>
          </div>
        </div>

        {/* Payment Summary Card */}
        <div className="rp-price-card rp-fade-in rp-delay-2">
          <h3 className="rp-card-title"><FiDollarSign /> Payment Summary</h3>

          <div className="rp-price-row">
            <span>Repair Charges</span>
            <strong style={{ color: 'var(--text-primary)' }}>₹{repair.repairPrice?.toLocaleString() || 0}</strong>
          </div>
          <div className="rp-price-row">
            <span>Platform Fee</span>
            <strong style={{ color: 'var(--text-primary)' }}>₹0</strong>
          </div>
          <div className="rp-price-row">
            <span>Payment Status</span>
            <span className={`rp-status-badge ${isPaid ? 'paid' : 'pending'}`}>
              {isPaid ? <><FiCheck /> Paid</> : <><FiClock /> Pending</>}
            </span>
          </div>

          <div className="rp-total-row">
            <span className="rp-total-label">Total Amount</span>
            <span className="rp-total-amount">₹{repair.repairPrice?.toLocaleString() || 0}</span>
          </div>
        </div>

        {/* Secure Payment Badge */}
        {canPay && (
          <div className="rp-secure-info rp-fade-in rp-delay-3">
            <FiShield className="rp-secure-icon" />
            <span>Your payment is secured with 256-bit SSL encryption via Razorpay</span>
          </div>
        )}

        {/* Action / Status */}
        {canPay ? (
          <button
            className={`rp-pay-btn rp-fade-in rp-delay-3 ${paying ? 'processing' : ''}`}
            onClick={handlePayment}
            disabled={paying}
          >
            {paying ? (
              <>
                <div className="rp-spinner" style={{ width: 20, height: 20, borderWidth: 2, borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }}></div>
                Processing Payment...
              </>
            ) : (
              <><FiCreditCard /> Pay ₹{repair.repairPrice?.toLocaleString() || 0} Now</>
            )}
          </button>
        ) : isPaid ? (
          <div className="rp-success-card rp-fade-in rp-delay-3">
            <div className="rp-success-icon">✅</div>
            <h3>Payment Completed!</h3>
            <p>Your repair payment has been received successfully. Thank you!</p>
          </div>
        ) : (
          <div className="rp-info-card rp-fade-in rp-delay-3">
            <div className="rp-info-icon"><FiAlertCircle /></div>
            <h3>Payment Not Available Yet</h3>
            <p>The repair price has not been finalized or the repair is still in progress</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RepairPayment;
