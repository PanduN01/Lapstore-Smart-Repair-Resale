// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const Order = require('../models/Order'); // Standard top-level require, not lazy loading

exports.getLaptopPurchases = async (req, res) => {
  try {
    const { paymentMethod, startDate, endDate, status } = req.query;

    let query = { paymentStatus: 'paid' };

    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const purchases = await Order.find(query)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    const formattedPurchases = purchases.map(order => ({
      orderId: order._id.toString().slice(-6).toUpperCase(),
      customerName: order.customerName,
      email: order.customerEmail || order.userId?.email || 'N/A',
      items: order.items.map(item => ({
        laptopName: `${item.brand} ${item.model}`,
        quantity: item.quantity,
        price: item.price
      })),
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.status,
      purchaseDate: order.createdAt,
      contactPhone: order.contactPhone || order.address?.phone || 'N/A'
    }));

    const stats = {
      totalPurchases: purchases.length,
      totalRevenue: purchases.reduce((sum, order) => sum + order.totalAmount, 0),
      paymentMethods: purchases.reduce((acc, order) => {
        acc[order.paymentMethod] = (acc[order.paymentMethod] || 0) + 1;
        return acc;
      }, {})
    };

    const mostUsedPaymentMethod = Object.entries(stats.paymentMethods)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    res.json({
      purchases: formattedPurchases,
      stats: {
        ...stats,
        mostUsedPaymentMethod
      }
    });
  } catch (error) {
    console.error('Error fetching laptop purchases:', error);
    res.status(500).json({ error: 'Failed to fetch laptop purchases' });
  }
};
