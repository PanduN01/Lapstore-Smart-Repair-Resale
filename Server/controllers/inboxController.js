const Notification = require('../models/Notification');
const RepairRequest = require('../models/RepairRequest');

// Get user inbox notifications
exports.getUserInbox = async (req, res) => {
  try {
    const userId = req.user.userId;
    const notifications = await Notification.find({ userId, status: 'unread' })
      .populate('repairRequestId')
      .populate('repairId')
      .sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Accept repair from inbox
exports.acceptRepairFromInbox = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.userId.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const requestId = notification.repairRequestId || notification.repairId;
    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Repair request not found' });
    }

    if (request.status !== 'price_proposed') {
      return res.status(400).json({ message: 'Cannot approve this request' });
    }

    request.status = 'approved_by_user';
    request.repairPrice = request.estimatedPrice;
    await request.save();

    notification.status = 'read';
    notification.isRead = true;
    await notification.save();

    res.json({ message: 'Repair approved', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Cancel repair from inbox
exports.cancelRepairFromInbox = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.userId.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const requestId = notification.repairRequestId || notification.repairId;
    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Repair request not found' });
    }

    request.status = 'cancelled';
    await request.save();

    notification.status = 'read';
    notification.isRead = true;
    await notification.save();

    res.json({ message: 'Repair cancelled', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
