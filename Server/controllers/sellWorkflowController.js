const SellRequest = require('../models/SellRequest');
const Laptop = require('../models/Laptop');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendSellVerificationEmail, sendSellPriceProposalEmail, sendSellRejectionEmail, sendSellListedEmail } = require('../services/emailService');
const { getIO } = require('../services/socketService');

// ADMIN: Request Physical Verification
exports.requestVerification = async (req, res) => {
  try {
    const { adminMessage } = req.body;
    const sellRequest = await SellRequest.findById(req.params.id).populate('user');
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }

    // 🔒 LOCK: Prevent updates after final decision
    if (sellRequest.status === 'rejected' || sellRequest.status === 'listed_for_sale' || sellRequest.status === 'sold') {
      return res.status(400).json({ message: 'This request is already finalized and cannot be updated.' });
    }

    sellRequest.status = 'verification_requested';
    sellRequest.adminMessage = adminMessage;
    sellRequest.verificationDate = new Date();
    
    // Track physical verification request
    sellRequest.physicalVerification = {
      requested: true,
      requestedAt: new Date(),
      completed: false
    };
    
    await sellRequest.save();

    // Create notification
    const notification = new Notification({
      userId: sellRequest.user._id,
      sellRequestId: sellRequest._id,
      message: `Admin wants to physically verify your laptop (${sellRequest.brand} ${sellRequest.model}).`,
      type: 'verification_request',
      status: 'unread'
    });
    await notification.save();

    // Send email
    await sendSellVerificationEmail(
      sellRequest.user.email,
      sellRequest.user.name,
      sellRequest.brand,
      sellRequest.model,
      adminMessage
    );

    // Socket notification
    try {
      const io = getIO();
      io.to(sellRequest.user._id.toString()).emit('notification', {
        message: notification.message,
        type: 'verification_request'
      });
    } catch (err) {
      console.log('Socket notification failed:', err.message);
    }

    res.json({ message: 'Verification requested successfully', sellRequest });
  } catch (error) {
    console.error('Request verification error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Verify & Propose Price
exports.proposePrice = async (req, res) => {
  try {
    const { estimatedPrice, priceReasons } = req.body;
    
    if (!estimatedPrice) {
      return res.status(400).json({ message: 'Estimated price is required' });
    }

    if (!priceReasons || !Array.isArray(priceReasons) || priceReasons.length === 0) {
      return res.status(400).json({ message: 'Price reasons are required (must be an array)' });
    }

    const sellRequest = await SellRequest.findById(req.params.id).populate('user');
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }

    // 🔒 LOCK: Prevent updates after final decision
    if (sellRequest.status === 'rejected' || sellRequest.status === 'listed_for_sale' || sellRequest.status === 'sold') {
      return res.status(400).json({ message: 'This request is already finalized and cannot be updated.' });
    }

    // Mark physical verification as completed
    sellRequest.physicalVerification = {
      requested: true,
      requestedAt: sellRequest.physicalVerification?.requestedAt || sellRequest.verificationDate,
      completed: true,
      completedAt: new Date(),
      notes: 'Physical verification completed'
    };

    // Update price estimation with detailed reasons
    sellRequest.priceEstimation = {
      amount: estimatedPrice,
      reasons: priceReasons,
      estimatedAt: new Date(),
      estimatedBy: req.user.userId
    };

    // Legacy fields for backward compatibility
    sellRequest.estimatedPrice = estimatedPrice;
    sellRequest.priceReason = priceReasons.join('; ');
    sellRequest.status = 'price_proposed';
    sellRequest.priceProposedAt = new Date();
    
    await sellRequest.save();

    // Create notification
    const notification = new Notification({
      userId: sellRequest.user._id,
      sellRequestId: sellRequest._id,
      message: `Your laptop has been evaluated. Estimated price: ₹${estimatedPrice}. Please review and respond.`,
      type: 'sell_price_proposed',
      estimatedPrice,
      priceReasons: priceReasons,
      sellRequestData: {
        brand: sellRequest.brand,
        model: sellRequest.model,
        expectedPrice: sellRequest.expectedPrice,
        estimatedPrice: estimatedPrice
      },
      status: 'unread'
    });
    await notification.save();

    // Send email with accept/reject links
    await sendSellPriceProposalEmail(
      sellRequest.user.email,
      sellRequest.user.name,
      sellRequest.brand,
      sellRequest.model,
      estimatedPrice,
      priceReasons.join('\n'),
      sellRequest._id
    );

    // Socket notification
    try {
      const io = getIO();
      io.to(sellRequest.user._id.toString()).emit('notification', {
        message: notification.message,
        type: 'sell_price_proposed',
        estimatedPrice
      });
    } catch (err) {
      console.log('Socket notification failed:', err.message);
    }

    res.json({ message: 'Price proposed successfully', sellRequest });
  } catch (error) {
    console.error('Propose price error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// USER: Accept Price
exports.acceptPrice = async (req, res) => {
  try {
    const sellRequest = await SellRequest.findById(req.params.id).populate('user');
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }

    if (sellRequest.user._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (sellRequest.status !== 'price_proposed') {
      return res.status(400).json({ message: 'Price not yet proposed' });
    }

    sellRequest.status = 'price_accepted';
    sellRequest.priceAcceptedAt = new Date();
    await sellRequest.save();

    // Create notification
    const notification = new Notification({
      userId: sellRequest.user._id,
      sellRequestId: sellRequest._id,
      message: `You accepted the price offer of ₹${sellRequest.estimatedPrice} for ${sellRequest.brand} ${sellRequest.model}`,
      type: 'sell_request_update',
      status: 'unread'
    });
    await notification.save();

    res.json({ message: 'Price accepted successfully', sellRequest });
  } catch (error) {
    console.error('Accept price error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// USER: Reject Price
exports.rejectPrice = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    
    // ✅ REQUIRE REJECTION REASON
    if (!rejectionReason || rejectionReason.trim() === '') {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const sellRequest = await SellRequest.findById(req.params.id).populate('user');
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }

    if (sellRequest.user._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (sellRequest.status !== 'price_proposed') {
      return res.status(400).json({ message: 'Price not yet proposed' });
    }

    // 🔒 FINALIZE: Set status to rejected with reason
    sellRequest.status = 'rejected';
    sellRequest.rejectionReason = rejectionReason;
    await sellRequest.save();

    // Create notification
    const notification = new Notification({
      userId: sellRequest.user._id,
      sellRequestId: sellRequest._id,
      message: `Your sell request for ${sellRequest.brand} ${sellRequest.model} has been rejected. Reason: ${rejectionReason}`,
      type: 'sell_request_rejected',
      status: 'unread'
    });
    await notification.save();

    // Send email
    await sendSellRejectionEmail(
      sellRequest.user.email,
      sellRequest.user.name,
      sellRequest.brand,
      sellRequest.model,
      rejectionReason
    );

    res.json({ message: 'Price rejected', sellRequest });
  } catch (error) {
    console.error('Reject price error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: List on Marketplace
exports.listOnMarketplace = async (req, res) => {
  try {
    const { highlights, featured } = req.body;
    const sellRequest = await SellRequest.findById(req.params.id).populate('user');
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }

    if (sellRequest.status !== 'price_accepted') {
      return res.status(400).json({ message: 'Price must be accepted first' });
    }

    // 🔒 LOCK: Prevent duplicate listing
    if (sellRequest.status === 'listed_for_sale') {
      return res.status(400).json({ message: 'This laptop is already listed on the marketplace.' });
    }

    // Create laptop listing with marketplace details
    const laptop = new Laptop({
      brand: sellRequest.brand,
      model: `${sellRequest.model} (${sellRequest.condition})`,
      price: sellRequest.estimatedPrice || sellRequest.priceEstimation?.amount,
      specs: `${sellRequest.processor}, ${sellRequest.ram} RAM, ${sellRequest.storage} Storage`,
      images: sellRequest.images,
      videoUrl: sellRequest.video || '',
      imageUrl: sellRequest.images[0] || '',
      source: 'user_sell',
      verified: true,
      condition: sellRequest.condition,
      seller: sellRequest.user._id,
      status: 'available',
      highlights: highlights || [],
      featured: featured || false
    });
    
    await laptop.save();

    // 🔒 FINALIZE: Update sell request to listed_for_sale
    sellRequest.status = 'listed_for_sale';
    sellRequest.listedAt = new Date();
    sellRequest.listedProductId = laptop._id;
    
    // Update marketplace listing details
    sellRequest.marketplaceListing = {
      isListed: true,
      listedAt: new Date(),
      views: 0,
      inquiries: 0,
      finalPrice: laptop.price,
      condition: sellRequest.condition,
      highlights: highlights || [],
      featured: featured || false
    };
    
    await sellRequest.save();

    // Create notification
    const notification = new Notification({
      userId: sellRequest.user._id,
      sellRequestId: sellRequest._id,
      message: `Your laptop ${sellRequest.brand} ${sellRequest.model} is now listed on the marketplace!`,
      type: 'sell_listed',
      status: 'unread'
    });
    await notification.save();

    // Send email
    await sendSellListedEmail(
      sellRequest.user.email,
      sellRequest.user.name,
      sellRequest.brand,
      sellRequest.model,
      sellRequest.estimatedPrice
    );

    // Socket notification
    try {
      const io = getIO();
      io.to(sellRequest.user._id.toString()).emit('notification', {
        message: notification.message,
        type: 'sell_listed'
      });
      
      // Broadcast new listing to all connected users
      io.emit('marketplace:new_listing', {
        laptopId: laptop._id,
        brand: laptop.brand,
        model: laptop.model,
        price: laptop.price,
        image: laptop.images[0]
      });
    } catch (err) {
      console.log('Socket notification failed:', err.message);
    }

    res.json({ message: 'Laptop listed successfully', laptop, sellRequest });
  } catch (error) {
    console.error('List on marketplace error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get workflow timeline
exports.getWorkflowTimeline = async (req, res) => {
  try {
    const sellRequest = await SellRequest.findById(req.params.id);
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Sell request not found' });
    }

    const timeline = [
      { stage: 'pending', completed: true, date: sellRequest.createdAt },
      { stage: 'verification_requested', completed: sellRequest.verificationDate !== undefined, date: sellRequest.verificationDate },
      { stage: 'price_proposed', completed: sellRequest.priceProposedAt !== undefined, date: sellRequest.priceProposedAt },
      { stage: 'price_accepted', completed: sellRequest.priceAcceptedAt !== undefined, date: sellRequest.priceAcceptedAt },
      { stage: 'listed_for_sale', completed: sellRequest.listedAt !== undefined, date: sellRequest.listedAt }
    ];

    res.json({ timeline, currentStatus: sellRequest.status });
  } catch (error) {
    console.error('Get timeline error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
