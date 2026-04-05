import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import jsPDF from 'jspdf';
import './PaymentHistory.css';

const PaymentHistory = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPaymentHistory = useCallback(async () => {
    try {
      console.log('📡 Fetching payment history...');
      const res = await api.get('/payment/history');
      console.log('✅ Payment history response:', res.data);
      console.log('📊 Number of payments:', res.data.length);
      setPayments(res.data);
    } catch (error) {
      console.error('❌ Error fetching payment history:', error);
      console.error('❌ Error response:', error.response?.data);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchPaymentHistory();
  }, [fetchPaymentHistory]);

  const downloadReceipt = (payment) => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Lapstore', 105, 20, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Laptop Repair & Sales Platform', 105, 28, { align: 'center' });

    // Line separator
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    // Receipt Title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('PAYMENT RECEIPT', 105, 45, { align: 'center' });

    // Payment Details
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    let yPos = 60;

    doc.text(`Payment ID: ${payment._id}`, 20, yPos);
    yPos += 8;

    if (payment.transactionId) {
      doc.text(`Transaction ID: ${payment.transactionId}`, 20, yPos);
      yPos += 8;
    }

    doc.text(`Payment Type: ${payment.paymentType === 'repair' ? 'Repair Service' : 'Laptop Purchase'}`, 20, yPos);
    yPos += 8;

    doc.text(`Payment Date: ${new Date(payment.createdAt).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`, 20, yPos);
    yPos += 8;

    doc.text(`Payment Method: ${payment.paymentMethod}`, 20, yPos);
    yPos += 8;

    doc.text(`Payment Status: ${payment.paymentStatus.toUpperCase()}`, 20, yPos);
    yPos += 15;

    // Service Details
    doc.setFont('helvetica', 'bold');
    doc.text('Service Details:', 20, yPos);
    yPos += 8;

    doc.setFont('helvetica', 'normal');
    if (payment.laptopName) {
      doc.text(`Laptop/Item: ${payment.laptopName}`, 20, yPos);
      yPos += 8;
    }

    if (payment.serviceType) {
      doc.text(`Service Type: ${payment.serviceType}`, 20, yPos);
      yPos += 8;
    }

    if (payment.technicianName && payment.paymentType === 'repair') {
      doc.text(`Technician: ${payment.technicianName}`, 20, yPos);
      yPos += 8;
    }

    yPos += 10;

    // Amount Box
    doc.setFillColor(240, 240, 240);
    doc.rect(20, yPos, 170, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(`Total Amount Paid: ₹${payment.amount.toLocaleString('en-IN')}`, 105, yPos + 13, { align: 'center' });

    yPos += 35;

    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Thank you for choosing Lapstore!', 105, yPos, { align: 'center' });
    yPos += 6;
    doc.text('For any queries, please contact our support team.', 105, yPos, { align: 'center' });

    // Line separator
    yPos += 10;
    doc.setLineWidth(0.5);
    doc.line(20, yPos, 190, yPos);

    yPos += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated on: ${new Date().toLocaleString('en-IN')}`, 105, yPos, { align: 'center' });

    // Save PDF
    doc.save(`Lapstore_Receipt_${payment._id.substring(0, 8)}.pdf`);
  };

  if (loading) {
    return <div className="loading">Loading payment history...</div>;
  }

  return (
    <div className="payment-history-page">
      <button onClick={() => navigate('/dashboard')} className="back-button">
        ← Back to Dashboard
      </button>

      <h1>Payment History</h1>
      <p className="subtitle">View all your completed payments and download receipts</p>

      {payments.length === 0 ? (
        <div className="empty-state">
          <p>No payment history found</p>
          <button onClick={() => navigate('/shop-laptops')} className="shop-btn">
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="payments-list">
          {payments.map((payment) => (
            <div key={payment._id} className="payment-card">
              <div className="payment-header">
                <div className="payment-type-badge">
                  {payment.paymentType === 'repair' ? '🔧 Repair' : '💻 Purchase'}
                </div>
                <span className={`payment-status status-${payment.paymentStatus}`}>
                  {payment.paymentStatus.toUpperCase()}
                </span>
              </div>

              <div className="payment-body">
                <div className="payment-info">
                  <div className="info-row">
                    <span className="label">Payment ID:</span>
                    <span className="value">{payment._id.substring(0, 12)}...</span>
                  </div>

                  {payment.transactionId && (
                    <div className="info-row">
                      <span className="label">Transaction ID:</span>
                      <span className="value">{payment.transactionId}</span>
                    </div>
                  )}

                  <div className="info-row">
                    <span className="label">Date:</span>
                    <span className="value">
                      {new Date(payment.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  {payment.laptopName && (
                    <div className="info-row">
                      <span className="label">Item:</span>
                      <span className="value">{payment.laptopName}</span>
                    </div>
                  )}

                  {payment.serviceType && (
                    <div className="info-row">
                      <span className="label">Service:</span>
                      <span className="value">{payment.serviceType}</span>
                    </div>
                  )}

                  {payment.technicianName && payment.paymentType === 'repair' && (
                    <div className="info-row">
                      <span className="label">Technician:</span>
                      <span className="value">{payment.technicianName}</span>
                    </div>
                  )}

                  <div className="info-row">
                    <span className="label">Payment Method:</span>
                    <span className="value">{payment.paymentMethod}</span>
                  </div>

                  <div className="info-row amount-row">
                    <span className="label">Amount Paid:</span>
                    <span className="value amount">₹{payment.amount.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="payment-footer">
                <button
                  onClick={() => downloadReceipt(payment)}
                  className="download-receipt-btn"
                >
                  📄 Download Receipt
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PaymentHistory;
