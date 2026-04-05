const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const User = require('../models/User');
const { auth, isAdmin } = require('../middleware/auth');

// ─── PUBLIC: Get approved reviews for homepage ───
router.get('/approved', async (req, res) => {
  try {
    const reviews = await Review.find({ status: 'approved' })
      .sort({ showOnHomepage: -1, createdAt: -1 })
      .limit(10)
      .select('userName serviceType rating title text createdAt');
    res.json(reviews);
  } catch (err) {
    console.error('Error fetching approved reviews:', err);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

// ─── USER: Submit a review (auth required) ───
router.post('/', auth, async (req, res) => {
  try {
    const { serviceType, rating, title, text, relatedOrderId, relatedRepairId, relatedSellRequestId } = req.body;

    if (!serviceType || !rating || !text) {
      return res.status(400).json({ message: 'Service type, rating, and review text are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    if (text.length > 500) {
      return res.status(400).json({ message: 'Review text must be under 500 characters' });
    }

    // Get user name from DB
    const user = await User.findById(req.user.userId).select('name').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Check if user already reviewed this specific service type (general)
    const existingFilter = { userId: req.user.userId, serviceType };
    if (relatedOrderId) existingFilter.relatedOrderId = relatedOrderId;
    if (relatedRepairId) existingFilter.relatedRepairId = relatedRepairId;
    if (relatedSellRequestId) existingFilter.relatedSellRequestId = relatedSellRequestId;

    // Only prevent duplicates if there's a specific related ID
    if (relatedOrderId || relatedRepairId || relatedSellRequestId) {
      const existingReview = await Review.findOne(existingFilter);
      if (existingReview) {
        return res.status(400).json({ message: 'You have already submitted a review for this service' });
      }
    }

    const review = new Review({
      userId: req.user.userId,
      userName: user.name,
      serviceType,
      rating,
      title: title || '',
      text,
      relatedOrderId: relatedOrderId || undefined,
      relatedRepairId: relatedRepairId || undefined,
      relatedSellRequestId: relatedSellRequestId || undefined,
      status: 'pending'
    });

    await review.save();
    res.status(201).json({ message: 'Review submitted! It will appear after admin approval.', review });
  } catch (err) {
    console.error('Error submitting review:', err);
    res.status(500).json({ message: 'Error submitting review' });
  }
});

// ─── USER: Get my reviews ───
router.get('/my-reviews', auth, async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.user.userId })
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    console.error('Error fetching user reviews:', err);
    res.status(500).json({ message: 'Error fetching your reviews' });
  }
});

// ─── ADMIN: Get all reviews (with filters) ───
router.get('/admin/all', auth, isAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;

    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .populate('userId', 'name email');
    res.json(reviews);
  } catch (err) {
    console.error('Error fetching reviews for admin:', err);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

// ─── ADMIN: Approve a review ───
router.put('/admin/:id/approve', auth, isAdmin, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    review.status = 'approved';
    review.showOnHomepage = true;
    await review.save();
    res.json({ message: 'Review approved and will now show on homepage', review });
  } catch (err) {
    console.error('Error approving review:', err);
    res.status(500).json({ message: 'Error approving review' });
  }
});

// ─── ADMIN: Reject a review ───
router.put('/admin/:id/reject', auth, isAdmin, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    review.status = 'rejected';
    review.showOnHomepage = false;
    review.adminNote = req.body.reason || '';
    await review.save();
    res.json({ message: 'Review rejected', review });
  } catch (err) {
    console.error('Error rejecting review:', err);
    res.status(500).json({ message: 'Error rejecting review' });
  }
});

// ─── ADMIN: Toggle homepage visibility ───
router.put('/admin/:id/toggle-homepage', auth, isAdmin, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    review.showOnHomepage = !review.showOnHomepage;
    await review.save();
    res.json({ message: `Review ${review.showOnHomepage ? 'will' : 'will not'} show on homepage`, review });
  } catch (err) {
    console.error('Error toggling homepage:', err);
    res.status(500).json({ message: 'Error updating review' });
  }
});

// ─── ADMIN: Delete a review ───
router.delete('/admin/:id', auth, isAdmin, async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted' });
  } catch (err) {
    console.error('Error deleting review:', err);
    res.status(500).json({ message: 'Error deleting review' });
  }
});

module.exports = router;
