const SellRequest = require('../models/SellRequest');
const { sendNewSellRequestAdminEmail } = require('../services/emailService');

// Helper: Auto-sync stale sell requests where laptop was sold but status still shows listed_for_sale
const syncStaleSellRequests = async (filter = {}) => {
  try {
    const Laptop = require('../models/Laptop');
    const staleRequests = await SellRequest.find({ ...filter, status: 'listed_for_sale' });
    for (const sr of staleRequests) {
      if (sr.listedProductId) {
        const laptop = await Laptop.findById(sr.listedProductId);
        if (!laptop || laptop.status === 'sold') {
          sr.status = 'sold';
          sr.soldAt = laptop?.updatedAt || new Date();
          if (sr.marketplaceListing) sr.marketplaceListing.isListed = false;
          await sr.save();
        }
      }
    }
  } catch (err) {
    console.error('Auto-sync sell requests error:', err.message);
  }
};
const Laptop = require('../models/Laptop');

// Calculate estimated price
const calculateEstimatedPrice = (ram, storage, age, condition) => {
  let basePrice = 10000;
  
  // RAM factor
  const ramValue = parseInt(ram);
  if (ramValue >= 16) basePrice += 8000;
  else if (ramValue >= 8) basePrice += 5000;
  else if (ramValue >= 4) basePrice += 2000;
  
  // Storage factor
  const storageValue = parseInt(storage);
  if (storageValue >= 512) basePrice += 5000;
  else if (storageValue >= 256) basePrice += 3000;
  
  // Age factor
  const ageValue = parseInt(age);
  if (ageValue <= 1) basePrice *= 0.9;
  else if (ageValue <= 2) basePrice *= 0.7;
  else if (ageValue <= 3) basePrice *= 0.5;
  else basePrice *= 0.3;
  
  // Condition factor
  const conditionMultiplier = {
    'Excellent': 1.0,
    'Good': 0.85,
    'Average': 0.65,
    'Damaged': 0.4
  };
  basePrice *= conditionMultiplier[condition] || 0.5;
  
  const min = Math.floor(basePrice * 0.9);
  const max = Math.floor(basePrice * 1.1);
  
  return { min, max };
};

// Create sell request
exports.createSellRequest = async (req, res) => {
  try {
    console.log('📝 Creating sell request...');
    console.log('User ID:', req.user.userId);
    console.log('Files received:', req.files);
    
    const { brand, model, processor, ram, storage, age, condition, expectedPrice, description, address, city, state, pincode, phone } = req.body;
    
    const images = req.files?.images?.map(file => {
      console.log('Image file:', file.filename);
      return `/uploads/sell-laptops/${file.filename}`;
    }) || [];
    const video = req.files?.video?.[0] ? `/uploads/sell-laptops/${req.files.video[0].filename}` : '';
    
    console.log('Images to save:', images);
    console.log('Video to save:', video);
    
    const sellRequest = new SellRequest({
      user: req.user.userId,
      brand,
      model,
      processor,
      ram,
      storage,
      age,
      condition,
      expectedPrice,
      description,
      images,
      video,
      address,
      city,
      state,
      pincode,
      phone
    });
    
    await sellRequest.save();
    
    // Notify admin via email (non-blocking)
    try {
      const User = require('../models/User');
      const seller = await User.findById(req.user.userId).select('name email');
      await sendNewSellRequestAdminEmail({
        brand, model, processor, ram, storage, condition, expectedPrice,
        sellerName: seller?.name || 'Unknown',
        sellerEmail: seller?.email || 'N/A'
      });
    } catch (emailErr) { console.error('Admin sell email failed:', emailErr.message); }
    
    res.status(201).json({
      message: 'Sell request submitted successfully',
      sellRequest
    });
  } catch (error) {
    console.error('Create sell request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get user's sell requests
exports.getMySellRequests = async (req, res) => {
  try {
    // Auto-sync stale statuses for this user
    await syncStaleSellRequests({ user: req.user.userId });
    
    const requests = await SellRequest.find({ user: req.user.userId }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('getMySellRequests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// USER: Dismiss a sold/rejected sell request (mark as acknowledged)
exports.dismissSellRequest = async (req, res) => {
  try {
    const sellRequest = await SellRequest.findById(req.params.id);
    if (!sellRequest) return res.status(404).json({ message: 'Request not found' });
    if (sellRequest.user.toString() !== req.user.userId) return res.status(403).json({ message: 'Unauthorized' });
    if (sellRequest.status !== 'sold' && sellRequest.status !== 'rejected') {
      return res.status(400).json({ message: 'Only sold or rejected requests can be dismissed' });
    }
    sellRequest.dismissed = true;
    sellRequest.dismissedAt = new Date();
    await sellRequest.save();
    res.json({ message: 'Request dismissed successfully' });
  } catch (error) {
    console.error('Dismiss sell request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single sell request (does NOT increment views)
exports.getSellRequestById = async (req, res) => {
  try {
    const request = await SellRequest.findById(req.params.id).populate('user', 'name email');
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Increment view count (only for customers)
exports.incrementViews = async (req, res) => {
  try {
    // Check if user is admin - don't increment views for admin
    if (req.user && (req.user.isAdmin || req.user.role === 'admin')) {
      return res.json({ message: 'Admin view ignored', views: 0 });
    }

    const request = await SellRequest.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    res.json({ views: request.views });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get estimated price
exports.getEstimatedPrice = async (req, res) => {
  try {
    const { ram, storage, age, condition } = req.body;
    const estimatedPrice = calculateEstimatedPrice(ram, storage, age, condition);
    res.json(estimatedPrice);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ADMIN: Get all sell requests
exports.getAllSellRequests = async (req, res) => {
  try {
    // Auto-sync stale statuses
    await syncStaleSellRequests();
    
    const requests = await SellRequest.find().populate('user', 'name email phone').sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ADMIN: Update status (does NOT modify views)
exports.updateSellRequestStatus = async (req, res) => {
  try {
    const { status, adminMessage, rejectionReason } = req.body;
    
    const sellRequest = await SellRequest.findById(req.params.id).populate('user');
    
    if (!sellRequest) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // 🔒 LOCK: Prevent updates after final decision (allow reopen from rejected)
    if (sellRequest.status === 'listed_for_sale' || sellRequest.status === 'sold') {
      return res.status(400).json({ message: 'This request is already finalized and cannot be updated.' });
    }
    if (sellRequest.status === 'rejected' && status !== 'pending') {
      return res.status(400).json({ message: 'Rejected requests can only be reopened (set to pending).' });
    }

    // ✅ REQUIRE REJECTION REASON when rejecting
    if (status === 'rejected' && (!rejectionReason || rejectionReason.trim() === '')) {
      return res.status(400).json({ message: 'Rejection reason is required when rejecting a request' });
    }

    // Update status and fields
    sellRequest.status = status;
    if (adminMessage) sellRequest.adminMessage = adminMessage;
    if (rejectionReason) sellRequest.rejectionReason = rejectionReason;
    
    await sellRequest.save();

    // 📧 SEND EMAIL on admin response
    const User = require('../models/User');
    const user = await User.findById(sellRequest.user._id);
    
    if (user) {
      const { sendEmail } = require('../services/emailService');
      
      let emailMessage = `Hello ${user.name},\n\nYour sell laptop request has been reviewed by the admin.\n\nStatus: ${status}\n`;
      
      if (status === 'rejected' && rejectionReason) {
        emailMessage += `\nReason: ${rejectionReason}\n`;
      }
      
      if (adminMessage) {
        emailMessage += `\nAdmin Message: ${adminMessage}\n`;
      }
      
      emailMessage += `\nPlease check your dashboard for more details.\n\nThank you,\nLapStore Team`;
      
      await sendEmail(
        user.email,
        'Update on Your Sell Request - LapStore',
        emailMessage
      );
    }

    // 🔔 CREATE NOTIFICATION
    const Notification = require('../models/Notification');
    await Notification.create({
      userId: sellRequest.user._id,
      sellRequestId: sellRequest._id,
      message: status === 'rejected'
        ? `Your sell request was rejected. Reason: ${rejectionReason}`
        : `Your sell request status updated to ${status}`,
      type: 'sell_request_update',
      status: 'unread'
    });
    
    res.json({ message: 'Status updated successfully', request: sellRequest });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: List as product
exports.listAsProduct = async (req, res) => {
  try {
    const sellRequest = await SellRequest.findById(req.params.id);
    if (!sellRequest) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    const { finalPrice, specs } = req.body;
    
    const laptop = new Laptop({
      brand: sellRequest.brand,
      model: `${sellRequest.model} (Used - ${sellRequest.condition})`,
      price: finalPrice || sellRequest.expectedPrice,
      specs: specs || `${sellRequest.processor}, ${sellRequest.ram} RAM, ${sellRequest.storage} Storage`,
      description: sellRequest.description,
      images: sellRequest.images,
      videoUrl: sellRequest.video,
      imageUrl: sellRequest.images[0] || '',
      condition: sellRequest.condition
    });
    
    await laptop.save();
    
    sellRequest.status = 'listed';
    await sellRequest.save();
    
    res.json({ message: 'Laptop listed successfully', laptop });
  } catch (error) {
    console.error('List as product error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
