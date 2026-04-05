const CustomOffer = require('../models/CustomOffer');
const Inquiry = require('../models/Inquiry');
const Laptop = require('../models/Laptop');
const Notification = require('../models/Notification');
const { getIO } = require('../services/socketService');

// SELLER: Create a custom offer for the buyer in this inquiry
exports.createOffer = async (req, res) => {
  try {
    const { offeredPrice } = req.body;
    const sellerId = req.user.userId;

    if (!offeredPrice || offeredPrice <= 0) {
      return res.status(400).json({ message: 'Valid offered price is required' });
    }

    const inquiry = await Inquiry.findById(req.params.inquiryId)
      .populate('laptop')
      .populate('buyer', 'name')
      .populate('seller', 'name');

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    // Only the seller of this inquiry can create an offer
    if (inquiry.seller?._id.toString() !== sellerId) {
      return res.status(403).json({ message: 'Only the seller can create an offer' });
    }

    if (inquiry.status === 'closed') {
      return res.status(400).json({ message: 'Inquiry is closed' });
    }

    const laptop = inquiry.laptop;

    if (offeredPrice >= laptop.price) {
      return res.status(400).json({ message: `Offered price must be less than the listed price of ₹${laptop.price.toLocaleString()}` });
    }

    // Cancel any existing pending offer for this inquiry
    await CustomOffer.updateMany(
      { inquiryId: inquiry._id, status: 'pending' },
      { status: 'expired' }
    );

    // Create new offer — expires in 24 hours
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const offer = await CustomOffer.create({
      inquiryId: inquiry._id,
      laptopId: laptop._id,
      sellerId,
      buyerId: inquiry.buyer._id,
      originalPrice: laptop.price,
      offeredPrice,
      expiresAt
    });

    // Add a system message to the chat
    inquiry.messages.push({
      sender: sellerId,
      senderRole: 'seller',
      message: `__OFFER__:${offer._id}`  // special marker parsed by frontend
    });
    inquiry.lastMessageAt = new Date();
    await inquiry.save();

    // Notify buyer
    const notification = new Notification({
      userId: inquiry.buyer._id,
      message: `${inquiry.seller?.name || 'Seller'} sent you a special offer: ₹${offeredPrice.toLocaleString()} for ${laptop.brand} ${laptop.model}`,
      type: 'marketplace_inquiry',
      status: 'unread'
    });
    await notification.save();

    try {
      const io = getIO();
      io.to(inquiry.buyer._id.toString()).emit('marketplace:offer', {
        offerId: offer._id,
        offeredPrice,
        laptopName: `${laptop.brand} ${laptop.model}`
      });
    } catch (_) { /* socket optional */ }

    // Return updated inquiry + offer
    const updatedInquiry = await Inquiry.findById(inquiry._id)
      .populate('laptop', 'brand model price images imageUrl specs condition')
      .populate('buyer', 'name email')
      .populate('seller', 'name email')
      .populate('messages.sender', 'name');

    res.status(201).json({ offer, inquiry: updatedInquiry });
  } catch (error) {
    console.error('Create offer error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// BUYER: Accept the offer
exports.acceptOffer = async (req, res) => {
  try {
    const buyerId = req.user.userId;
    const offer = await CustomOffer.findById(req.params.offerId)
      .populate('laptopId')
      .populate('sellerId', 'name')
      .populate('buyerId', 'name');

    if (!offer) return res.status(404).json({ message: 'Offer not found' });
    if (offer.buyerId._id.toString() !== buyerId) {
      return res.status(403).json({ message: 'Only the buyer can accept this offer' });
    }
    if (offer.status !== 'pending') {
      return res.status(400).json({ message: `Offer is already ${offer.status}` });
    }
    if (new Date() > offer.expiresAt) {
      offer.status = 'expired';
      await offer.save();
      return res.status(400).json({ message: 'This offer has expired' });
    }

    offer.status = 'accepted';
    offer.acceptedAt = new Date();
    await offer.save();

    // Notify seller
    const notification = new Notification({
      userId: offer.sellerId._id,
      message: `${offer.buyerId?.name || 'Buyer'} accepted your offer of ₹${offer.offeredPrice.toLocaleString()}!`,
      type: 'marketplace_inquiry',
      status: 'unread'
    });
    await notification.save();

    try {
      const io = getIO();
      io.to(offer.sellerId._id.toString()).emit('marketplace:offer_accepted', {
        offerId: offer._id,
        offeredPrice: offer.offeredPrice
      });
    } catch (_) { /* socket optional */ }

    res.json({ message: 'Offer accepted', offer });
  } catch (error) {
    console.error('Accept offer error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// BUYER: Decline the offer
exports.declineOffer = async (req, res) => {
  try {
    const buyerId = req.user.userId;
    const offer = await CustomOffer.findById(req.params.offerId);

    if (!offer) return res.status(404).json({ message: 'Offer not found' });
    if (offer.buyerId.toString() !== buyerId) {
      return res.status(403).json({ message: 'Only the buyer can decline this offer' });
    }
    if (offer.status !== 'pending') {
      return res.status(400).json({ message: `Offer is already ${offer.status}` });
    }

    offer.status = 'declined';
    offer.declinedAt = new Date();
    await offer.save();

    res.json({ message: 'Offer declined', offer });
  } catch (error) {
    console.error('Decline offer error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get offer by ID (used by frontend to render offer card)
exports.getOffer = async (req, res) => {
  try {
    const offer = await CustomOffer.findById(req.params.offerId)
      .populate('laptopId', 'brand model images imageUrl')
      .populate('sellerId', 'name')
      .populate('buyerId', 'name');

    if (!offer) return res.status(404).json({ message: 'Offer not found' });

    // Auto-expire if past expiry
    if (offer.status === 'pending' && new Date() > offer.expiresAt) {
      offer.status = 'expired';
      await offer.save();
    }

    res.json(offer);
  } catch (error) {
    console.error('Get offer error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
