const Inquiry = require('../models/Inquiry');
const Laptop = require('../models/Laptop');
const Notification = require('../models/Notification');
const { sendEmail } = require('../services/emailService');
const { getIO } = require('../services/socketService');

// Create new inquiry
exports.createInquiry = async (req, res) => {
  try {
    const { laptopId, message } = req.body;

    if (!message || message.trim() === '') {
      return res.status(400).json({ message: 'Message is required' });
    }

    const laptop = await Laptop.findById(laptopId).populate('seller');
    
    if (!laptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    if (laptop.status !== 'available') {
      return res.status(400).json({ message: 'This laptop is no longer available' });
    }

    // Check if inquiry already exists
    let inquiry = await Inquiry.findOne({
      laptop: laptopId,
      buyer: req.user.userId,
      status: { $in: ['open', 'in_progress'] }
    });

    if (inquiry) {
      // Add message to existing inquiry
      inquiry.messages.push({
        sender: req.user.userId,
        senderRole: 'buyer',
        message: message.trim()
      });
      inquiry.lastMessageAt = new Date();
      await inquiry.save();
    } else {
      // Create new inquiry
      inquiry = new Inquiry({
        laptop: laptopId,
        buyer: req.user.userId,
        seller: laptop.seller?._id,
        messages: [{
          sender: req.user.userId,
          senderRole: 'buyer',
          message: message.trim()
        }]
      });
      await inquiry.save();

      // Increment inquiry count
      laptop.inquiries = (laptop.inquiries || 0) + 1;
      await laptop.save();
    }

    // Notify seller
    if (laptop.seller) {
      const notification = new Notification({
        userId: laptop.seller._id,
        message: `New inquiry for your laptop: ${laptop.brand} ${laptop.model}`,
        type: 'marketplace_inquiry',
        status: 'unread'
      });
      await notification.save();

      // Send email (non-blocking)
      try {
        await sendEmail(
          laptop.seller.email,
          'New Inquiry for Your Laptop - LapStore',
          `Hello ${laptop.seller.name},\n\nYou have received a new inquiry for your laptop ${laptop.brand} ${laptop.model}.\n\nMessage: ${message}\n\nPlease log in to your dashboard to respond.\n\nThank you,\nLapStore Team`
        );
      } catch (emailErr) {
        console.log('Inquiry email failed (non-fatal):', emailErr.message);
      }

      // Socket notification
      try {
        const io = getIO();
        io.to(laptop.seller._id.toString()).emit('marketplace:inquiry', {
          inquiryId: inquiry._id,
          laptopId: laptop._id,
          message: notification.message
        });
      } catch (err) {
        console.log('Socket notification failed:', err.message);
      }
    }

    res.status(201).json({ 
      message: 'Inquiry sent successfully', 
      inquiry 
    });
  } catch (error) {
    console.error('Create inquiry error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get user's inquiries (as buyer)
exports.getMyInquiries = async (req, res) => {
  try {
    // Exclude disabled inquiries where buyer has already viewed the note
    const inquiries = await Inquiry.find({
      buyer: req.user.userId,
      $or: [
        { 'disabledByAdmin.disabled': { $ne: true } },
        { 'disabledByAdmin.disabled': true, 'disabledByAdmin.buyerViewed': false }
      ]
    })
      .populate('laptop', 'brand model price images')
      .populate('seller', 'name email phone')
      .sort('-lastMessageAt');

    res.json(inquiries);
  } catch (error) {
    console.error('Get my inquiries error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get inquiries for seller's laptops
exports.getSellerInquiries = async (req, res) => {
  try {
    // Exclude disabled inquiries where seller has already viewed the note
    const inquiries = await Inquiry.find({
      seller: req.user.userId,
      $or: [
        { 'disabledByAdmin.disabled': { $ne: true } },
        { 'disabledByAdmin.disabled': true, 'disabledByAdmin.sellerViewed': false }
      ]
    })
      .populate('laptop', 'brand model price images')
      .populate('buyer', 'name email phone')
      .sort('-lastMessageAt');

    res.json(inquiries);
  } catch (error) {
    console.error('Get seller inquiries error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single inquiry with messages
exports.getInquiryById = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id)
      .populate('laptop', 'brand model price images')
      .populate('buyer', 'name email phone')
      .populate('seller', 'name email phone')
      .populate('messages.sender', 'name');

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    // Check authorization
    const userId = req.user.userId;
    const isAdmin = req.user.isAdmin || req.user.role === 'admin';
    
    if (!isAdmin && 
        inquiry.buyer._id.toString() !== userId && 
        inquiry.seller?._id.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Mark messages as read
    inquiry.messages.forEach(msg => {
      if (msg.sender._id.toString() !== userId) {
        msg.read = true;
      }
    });
    await inquiry.save();

    res.json(inquiry);
  } catch (error) {
    console.error('Get inquiry by ID error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Reply to inquiry
exports.replyToInquiry = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || message.trim() === '') {
      return res.status(400).json({ message: 'Message is required' });
    }

    const inquiry = await Inquiry.findById(req.params.id)
      .populate('laptop')
      .populate('buyer', 'name email')
      .populate('seller', 'name email');

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    // Determine sender role
    const userId = req.user.userId;
    const isAdmin = req.user.isAdmin || req.user.role === 'admin';
    let senderRole = 'admin';
    let recipientId = null;
    let recipientEmail = null;
    let recipientName = null;

    if (!isAdmin) {
      if (inquiry.buyer._id.toString() === userId) {
        senderRole = 'buyer';
        recipientId = inquiry.seller?._id;
        recipientEmail = inquiry.seller?.email;
        recipientName = inquiry.seller?.name;
      } else if (inquiry.seller?._id.toString() === userId) {
        senderRole = 'seller';
        recipientId = inquiry.buyer._id;
        recipientEmail = inquiry.buyer.email;
        recipientName = inquiry.buyer.name;
      } else {
        return res.status(403).json({ message: 'Unauthorized' });
      }
    }

    // Add message
    inquiry.messages.push({
      sender: userId,
      senderRole,
      message: message.trim()
    });
    inquiry.lastMessageAt = new Date();
    inquiry.status = 'in_progress';
    await inquiry.save();

    // Notify recipient
    if (recipientId) {
      const notification = new Notification({
        userId: recipientId,
        message: `New reply on inquiry for ${inquiry.laptop.brand} ${inquiry.laptop.model}`,
        type: 'marketplace_inquiry_reply',
        status: 'unread'
      });
      await notification.save();

      // Send email (non-blocking)
      try {
        await sendEmail(
          recipientEmail,
          'New Reply on Your Inquiry - LapStore',
          `Hello ${recipientName},\n\nYou have received a new reply on your inquiry for ${inquiry.laptop.brand} ${inquiry.laptop.model}.\n\nMessage: ${message}\n\nPlease log in to your dashboard to view and respond.\n\nThank you,\nLapStore Team`
        );
      } catch (emailErr) {
        console.log('Reply email failed (non-fatal):', emailErr.message);
      }

      // Socket notification for recipient's notification bell
      try {
        const io = getIO();
        io.to(recipientId.toString()).emit('marketplace:inquiry_response', {
          inquiryId: inquiry._id,
          message: notification.message
        });
      } catch (err) {
        console.log('Socket notification failed:', err.message);
      }
    }

    // Re-populate for full response with sender names
    const populatedInquiry = await Inquiry.findById(inquiry._id)
      .populate('laptop', 'brand model price images')
      .populate('buyer', 'name email phone')
      .populate('seller', 'name email phone')
      .populate('messages.sender', 'name');

    // Emit new message to the inquiry chat room for real-time updates
    try {
      const io = getIO();
      const newMsg = populatedInquiry.messages[populatedInquiry.messages.length - 1];
      io.to(`inquiry:${inquiry._id.toString()}`).emit('inquiry:newMessage', {
        inquiryId: inquiry._id.toString(),
        message: {
          _id: newMsg._id,
          sender: newMsg.sender,
          senderRole: newMsg.senderRole,
          message: newMsg.message,
          timestamp: newMsg.timestamp,
          read: newMsg.read
        }
      });
    } catch (err) {
      console.log('Inquiry chat socket failed:', err.message);
    }

    res.json({ 
      message: 'Reply sent successfully', 
      inquiry: populatedInquiry 
    });
  } catch (error) {
    console.error('Reply to inquiry error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Close inquiry
exports.closeInquiry = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    // Check authorization
    const userId = req.user.userId;
    const isAdmin = req.user.isAdmin || req.user.role === 'admin';
    
    if (!isAdmin && 
        inquiry.buyer.toString() !== userId && 
        inquiry.seller?.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    inquiry.status = 'closed';
    await inquiry.save();

    res.json({ message: 'Inquiry closed successfully', inquiry });
  } catch (error) {
    console.error('Close inquiry error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Get all inquiries
exports.getAllInquiries = async (req, res) => {
  try {
    const inquiries = await Inquiry.find()
      .populate('laptop', 'brand model price images condition')
      .populate('buyer', 'name email phone')
      .populate('seller', 'name email phone')
      .populate('adminNotes.admin', 'name')
      .sort('-lastMessageAt');

    res.json(inquiries);
  } catch (error) {
    console.error('Get all inquiries error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Add internal note to inquiry (only visible to admins)
exports.addAdminNote = async (req, res) => {
  try {
    const { note } = req.body;
    if (!note || note.trim() === '') {
      return res.status(400).json({ message: 'Note is required' });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    inquiry.adminNotes.push({
      admin: req.user.userId,
      note: note.trim()
    });
    await inquiry.save();

    const populated = await Inquiry.findById(inquiry._id)
      .populate('adminNotes.admin', 'name');

    res.json({ 
      message: 'Note added successfully',
      adminNotes: populated.adminNotes
    });
  } catch (error) {
    console.error('Add admin note error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Reply to inquiry as admin (visible to both buyer and seller)
exports.adminReplyToInquiry = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || message.trim() === '') {
      return res.status(400).json({ message: 'Message is required' });
    }

    const inquiry = await Inquiry.findById(req.params.id)
      .populate('laptop')
      .populate('buyer', 'name email')
      .populate('seller', 'name email');

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    // Add message as admin
    inquiry.messages.push({
      sender: req.user.userId,
      senderRole: 'admin',
      message: message.trim()
    });
    inquiry.lastMessageAt = new Date();
    await inquiry.save();

    // Notify both buyer and seller
    const recipients = [
      { id: inquiry.buyer?._id, name: inquiry.buyer?.name, email: inquiry.buyer?.email },
      { id: inquiry.seller?._id, name: inquiry.seller?.name, email: inquiry.seller?.email }
    ].filter(r => r.id);

    for (const recipient of recipients) {
      try {
        const notification = new Notification({
          userId: recipient.id,
          message: `🛡️ Admin message on inquiry for ${inquiry.laptop.brand} ${inquiry.laptop.model}`,
          type: 'marketplace_inquiry_reply',
          status: 'unread'
        });
        await notification.save();
      } catch (err) {
        console.log('Admin notification failed:', err.message);
      }
    }

    // Re-populate for response
    const populatedInquiry = await Inquiry.findById(inquiry._id)
      .populate('laptop', 'brand model price images')
      .populate('buyer', 'name email phone')
      .populate('seller', 'name email phone')
      .populate('messages.sender', 'name')
      .populate('adminNotes.admin', 'name');

    res.json({ 
      message: 'Admin reply sent successfully', 
      inquiry: populatedInquiry
    });
  } catch (error) {
    console.error('Admin reply error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Disable an inquiry conversation permanently
exports.disableInquiry = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || reason.trim() === '') {
      return res.status(400).json({ message: 'Reason is required' });
    }

    const inquiry = await Inquiry.findById(req.params.id)
      .populate('laptop', 'brand model')
      .populate('buyer', 'name email')
      .populate('seller', 'name email');

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    inquiry.disabledByAdmin = {
      disabled: true,
      reason: reason.trim(),
      disabledAt: new Date(),
      buyerViewed: false,
      sellerViewed: false
    };
    inquiry.status = 'closed';
    await inquiry.save();

    // Notify both parties
    const recipients = [
      inquiry.buyer?._id,
      inquiry.seller?._id
    ].filter(Boolean);

    for (const recipientId of recipients) {
      try {
        const notification = new Notification({
          userId: recipientId,
          message: `🛡️ Admin has disabled the conversation for ${inquiry.laptop.brand} ${inquiry.laptop.model}. Check your inquiries for details.`,
          type: 'marketplace_inquiry_reply',
          status: 'unread'
        });
        await notification.save();
      } catch (err) {
        console.log('Disable notification failed:', err.message);
      }
    }

    res.json({ message: 'Inquiry disabled successfully' });
  } catch (error) {
    console.error('Disable inquiry error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// USER: Acknowledge disable note (marks as viewed, then it disappears)
exports.acknowledgeDisableNote = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    const userId = req.user.userId;
    if (inquiry.buyer?.toString() === userId) {
      inquiry.disabledByAdmin.buyerViewed = true;
    } else if (inquiry.seller?.toString() === userId) {
      inquiry.disabledByAdmin.sellerViewed = true;
    } else {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await inquiry.save();
    res.json({ message: 'Note acknowledged' });
  } catch (error) {
    console.error('Acknowledge disable note error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = exports;
