import jsPDF from 'jspdf';

export const generatePaymentReceipt = (payment) => {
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
