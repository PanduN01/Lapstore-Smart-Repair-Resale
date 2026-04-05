const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Laptop = require('../models/Laptop');
const SellRequest = require('../models/SellRequest');
const Notification = require('../models/Notification');
const emailService = require('../services/emailService');
const { getIO } = require('../services/socketService');
const { creditSeller } = require('./walletController');

// Get orders by user email
exports.getOrdersByEmail = async (req, res) => {
  try {
    const { email } = req.params;
    const orders = await Order.find({ customerEmail: email }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Error fetching orders', error: error.message });
  }
};

// Get all orders (for admin)
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching all orders:', error);
    res.status(500).json({ message: 'Error fetching orders', error: error.message });
  }
};

// Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const order = await Order.findByIdAndUpdate(id, { status }, { new: true });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Error updating order status', error: error.message });
  }
};

// Get single order by ID
exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ message: 'Error fetching order', error: error.message });
  }
};

// Send order confirmation (email)
exports.sendConfirmation = async (req, res) => {
  try {
    const { orderId, customerName, contactEmail, orderDetails } = req.body;

    if (!contactEmail) {
      return res.status(400).json({ success: false, message: 'No email address provided' });
    }

    const emailResult = await emailService.sendOrderConfirmation(
      customerName,
      contactEmail,
      { orderId, totalAmount: orderDetails.totalAmount, items: orderDetails.items }
    );

    res.json({
      success: emailResult.success,
      message: emailResult.success
        ? 'Order confirmation email sent successfully'
        : 'Failed to send order confirmation email',
      details: {
        emailSent: emailResult.success,
        email: emailResult.success ? 'sent' : 'failed',
        error: emailResult.error || null
      }
    });
  } catch (error) {
    console.error('Error sending confirmation:', error);
    res.status(500).json({ success: false, message: 'Error sending confirmation', error: error.message });
  }
};

// Create a new order
exports.createOrder = async (req, res) => {
  try {
    const { customerName, customerEmail, address, items, totalAmount, paymentMethod, paymentId } = req.body;

    const userId = (req.user && (req.user.userId || req.user.id)) || req.body.userId || null;

    const order = new Order({
      userId,
      customerName,
      customerEmail,
      address,
      items,
      totalAmount,
      status: 'Pending',
      paymentMethod: paymentMethod || 'Cash on Delivery',
      paymentStatus: paymentMethod && paymentMethod !== 'Cash on Delivery' ? 'paid' : 'pending',
      paymentId: paymentId || null
    });

    await order.save();

    // Create payment record if payment is completed
    if (userId && order.paymentStatus === 'paid') {
      const laptopNames = items.map(item => `${item.quantity}x ${item.model}`).join(', ');
      await Payment.create({
        userId,
        orderId: order._id,
        paymentType: 'purchase',
        amount: totalAmount,
        paymentMethod: paymentMethod,
        paymentStatus: 'paid',
        transactionId: paymentId || `TXN_${Date.now()}`,
        laptopName: laptopNames,
        serviceType: 'Laptop Purchase'
      });
    }

    // Auto-mark marketplace laptops as sold and notify seller
    if (order.paymentStatus === 'paid') {
      for (const item of items) {
        if (!item.laptopId) continue;
        const laptop = await Laptop.findById(item.laptopId);
        if (laptop && laptop.source === 'user_sell' && laptop.status === 'available') {
          laptop.status = 'sold';
          await laptop.save();

          // Mark the linked SellRequest as sold
          try {
            await SellRequest.findOneAndUpdate(
              { listedProductId: laptop._id },
              { status: 'sold', soldAt: new Date(), 'marketplaceListing.isListed': false }
            );
          } catch (_) { /* non-fatal */ }

          if (laptop.seller) {
            const notification = new Notification({
              userId: laptop.seller,
              message: `Your laptop ${laptop.brand} ${laptop.model} has been sold for ₹${laptop.price?.toLocaleString()}!`,
              type: 'laptop_sold',
              status: 'unread'
            });
            await notification.save();
            try {
              const io = getIO();
              io.to(laptop.seller.toString()).emit('notification', {
                message: notification.message,
                type: 'laptop_sold'
              });
            } catch (_) { /* socket optional */ }

            // Credit seller wallet (5% platform commission deducted)
            try {
              await creditSeller(laptop.seller, item.price || laptop.price, order._id, `Sale of ${laptop.brand} ${laptop.model}`);
            } catch (_) { /* wallet credit non-fatal */ }
          }
        }
      }
    }

    res.status(201).json(order);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: 'Error creating order', error: error.message });
  }
};
