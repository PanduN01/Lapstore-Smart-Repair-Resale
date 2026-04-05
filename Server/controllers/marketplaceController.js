const Laptop = require('../models/Laptop');
const Inquiry = require('../models/Inquiry');
const SellRequest = require('../models/SellRequest');
const Notification = require('../models/Notification');
const { getIO } = require('../services/socketService');

// Get all marketplace laptops (public + authenticated)
exports.getMarketplaceLaptops = async (req, res) => {
  try {
    const { 
      brand, 
      minPrice, 
      maxPrice, 
      condition, 
      search, 
      sort = '-createdAt',
      page = 1,
      limit = 12
    } = req.query;

    const query = { 
      status: 'available',
      source: 'user_sell'  // Only show user-sold laptops in marketplace
    };

    // Filters
    if (brand) query.brand = brand;
    if (condition) query.condition = condition;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$or = [
        { brand: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
        { specs: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;
    
    const laptops = await Laptop.find(query)
      .populate('seller', 'name')
      .sort(sort)
      .limit(Number(limit))
      .skip(skip);

    const total = await Laptop.countDocuments(query);

    res.json({
      laptops,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get marketplace laptops error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single marketplace laptop with details
exports.getMarketplaceLaptopById = async (req, res) => {
  try {
    const laptop = await Laptop.findById(req.params.id)
      .populate('seller', 'name email phone');

    if (!laptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    // Increment views (only for non-admin users)
    if (!req.user || !req.user.isAdmin) {
      laptop.views = (laptop.views || 0) + 1;
      await laptop.save();
    }

    res.json(laptop);
  } catch (error) {
    console.error('Get laptop by ID error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get featured laptops
exports.getFeaturedLaptops = async (req, res) => {
  try {
    const laptops = await Laptop.find({
      status: 'available',
      source: 'user_sell',
      featured: true
    })
      .populate('seller', 'name')
      .sort('-createdAt')
      .limit(6);

    res.json(laptops);
  } catch (error) {
    console.error('Get featured laptops error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get marketplace statistics
exports.getMarketplaceStats = async (req, res) => {
  try {
    const totalLaptops = await Laptop.countDocuments({ 
      status: 'available', 
      source: 'user_sell' 
    });
    
    const brands = await Laptop.distinct('brand', { 
      status: 'available', 
      source: 'user_sell' 
    });
    
    const priceRange = await Laptop.aggregate([
      { $match: { status: 'available', source: 'user_sell' } },
      { $group: {
        _id: null,
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
        avgPrice: { $avg: '$price' }
      }}
    ]);

    res.json({
      totalLaptops,
      brands,
      priceRange: priceRange[0] || { minPrice: 0, maxPrice: 0, avgPrice: 0 }
    });
  } catch (error) {
    console.error('Get marketplace stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Toggle featured status
exports.toggleFeatured = async (req, res) => {
  try {
    const laptop = await Laptop.findById(req.params.id);
    
    if (!laptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    laptop.featured = !laptop.featured;
    await laptop.save();

    res.json({ 
      message: `Laptop ${laptop.featured ? 'featured' : 'unfeatured'} successfully`, 
      laptop 
    });
  } catch (error) {
    console.error('Toggle featured error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Mark laptop as sold
exports.markAsSold = async (req, res) => {
  try {
    const laptop = await Laptop.findById(req.params.id);
    
    if (!laptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    laptop.status = 'sold';
    await laptop.save();

    // Update the linked SellRequest status to 'sold'
    try {
      await SellRequest.findOneAndUpdate(
        { listedProductId: laptop._id },
        { 
          status: 'sold', 
          soldAt: new Date(),
          'marketplaceListing.isListed': false
        }
      );
    } catch (_) { /* non-fatal */ }

    // Notify seller
    if (laptop.seller) {
      const notification = new Notification({
        userId: laptop.seller,
        message: `Your laptop ${laptop.brand} ${laptop.model} has been sold!`,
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
      } catch (err) {
        console.log('Socket notification failed:', err.message);
      }
    }

    res.json({ message: 'Laptop marked as sold', laptop });
  } catch (error) {
    console.error('Mark as sold error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ADMIN: Remove from marketplace
exports.removeFromMarketplace = async (req, res) => {
  try {
    const laptop = await Laptop.findById(req.params.id);
    
    if (!laptop) {
      return res.status(404).json({ message: 'Laptop not found' });
    }

    // Update related sell request
    await SellRequest.findOneAndUpdate(
      { listedProductId: laptop._id },
      { 
        'marketplaceListing.isListed': false,
        status: 'rejected'
      }
    );

    await laptop.deleteOne();

    res.json({ message: 'Laptop removed from marketplace' });
  } catch (error) {
    console.error('Remove from marketplace error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = exports;
