const RepairRequest = require('../models/RepairRequest');
const User = require('../models/User');
const Payment = require('../models/Payment');

// Customer pays for completed repair
exports.payRepair = async (req, res) => {
  try {
    const { repairId } = req.params;
    const { paymentMethod, paymentId } = req.body;

    console.log('💳 Pay Repair - repairId:', repairId);
    console.log('💳 Pay Repair - req.user:', req.user);
    console.log('💳 Pay Repair - paymentMethod:', paymentMethod);

    const repair = await RepairRequest.findById(repairId)
      .populate('assignedTechnician', 'name')
      .populate('technicianId', 'name');
    if (!repair) {
      return res.status(404).json({ message: 'Repair request not found' });
    }

    console.log('🔧 Repair found - userId:', repair.userId, 'customerId:', repair.customerId);

    if (repair.status !== 'Completed') {
      return res.status(400).json({ message: 'Repair must be completed before payment' });
    }

    if (repair.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    if (!repair.repairPrice || repair.repairPrice <= 0) {
      return res.status(400).json({ message: 'Repair price not set' });
    }

    // Calculate earnings and fees
    const technicianEarnings = repair.repairPrice * 0.80;
    const platformFee = repair.repairPrice * 0.20;

    repair.paymentStatus = 'paid';
    repair.paymentMethod = paymentMethod;
    repair.paymentId = paymentId;
    repair.technicianEarnings = technicianEarnings;
    repair.platformFee = platformFee;
    repair.paymentDate = new Date();

    await repair.save();

    // Create payment record - Use authenticated user ID
    const technician = repair.assignedTechnician || repair.technicianId;
    const customerUserId = req.user.userId || req.user.id || repair.userId || repair.customerId;
    
    console.log('💾 Creating payment record for userId:', customerUserId);
    
    if (customerUserId) {
      const paymentRecord = await Payment.create({
        userId: customerUserId,
        repairId: repair._id,
        paymentType: 'repair',
        amount: repair.repairPrice,
        paymentMethod: paymentMethod,
        paymentStatus: 'paid',
        transactionId: paymentId,
        laptopName: repair.laptopModel,
        serviceType: repair.serviceType,
        technicianName: technician ? technician.name : 'N/A'
      });
      console.log('✅ Payment record created:', paymentRecord._id);
    } else {
      console.error('❌ No userId found to create payment record');
    }

    res.status(200).json({
      message: 'Payment successful',
      repair
    });
  } catch (err) {
    console.error('❌ Pay repair error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Admin: Get all repair payments
exports.getRepairPayments = async (req, res) => {
  try {
    const { paymentStatus, payoutStatus } = req.query;
    console.log('📊 Admin getting repair payments - filters:', { paymentStatus, payoutStatus });

    const filter = {};
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (payoutStatus) {
      filter.$or = [
        { technicianPayoutStatus: payoutStatus },
        { payoutStatus: payoutStatus }
      ];
    }

    const repairs = await RepairRequest.find(filter)
      .populate('customerId', 'name email')
      .populate('userId', 'name email')
      .populate('assignedTechnician', 'name email')
      .populate('technicianId', 'name email')
      .sort({ createdAt: -1 });

    console.log('📦 Found repairs:', repairs.length);

    // Calculate stats
    const totalRevenue = repairs
      .filter(r => r.paymentStatus === 'paid')
      .reduce((sum, r) => sum + (r.repairPrice || 0), 0);

    const totalPayouts = repairs
      .filter(r => (r.technicianPayoutStatus === 'paid' || r.payoutStatus === 'paid'))
      .reduce((sum, r) => sum + (r.technicianEarnings || 0), 0);

    const platformEarnings = repairs
      .filter(r => r.paymentStatus === 'paid')
      .reduce((sum, r) => sum + (r.platformFee || 0), 0);

    console.log('📊 Stats:', { totalRevenue, totalPayouts, platformEarnings });

    res.status(200).json({
      repairs,
      stats: {
        totalRevenue,
        totalPayouts,
        platformEarnings
      }
    });
  } catch (err) {
    console.error('❌ Get repair payments error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Admin: Release payout to technician
exports.releasePayout = async (req, res) => {
  try {
    const { repairId } = req.params;

    const repair = await RepairRequest.findById(repairId);
    if (!repair) {
      return res.status(404).json({ message: 'Repair request not found' });
    }

    if (repair.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'Payment not received yet' });
    }

    if (repair.technicianPayoutStatus === 'paid') {
      return res.status(400).json({ message: 'Payout already released' });
    }

    repair.technicianPayoutStatus = 'paid';
    repair.payoutStatus = 'paid';
    repair.status = 'repair_closed';
    await repair.save();

    res.status(200).json({
      message: 'Payout released successfully',
      repair
    });
  } catch (err) {
    console.error('Release payout error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Technician: Get earnings
exports.getTechnicianEarnings = async (req, res) => {
  try {
    const technicianId = req.user.userId;
    console.log('💰 Getting earnings for technician:', technicianId);

    // Get all repairs where technician is assigned AND payment is completed
    const repairs = await RepairRequest.find({ 
      $or: [
        { assignedTechnician: technicianId },
        { technicianId: technicianId }
      ],
      paymentStatus: 'paid'
    })
      .populate('customerId', 'name email')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    console.log('📦 Found repairs:', repairs.length);

    // Calculate stats
    const totalEarnings = repairs.reduce((sum, r) => sum + (r.technicianEarnings || 0), 0);
    const pendingPayouts = repairs
      .filter(r => (r.technicianPayoutStatus === 'pending' || r.payoutStatus === 'pending'))
      .reduce((sum, r) => sum + (r.technicianEarnings || 0), 0);
    const completedRepairs = repairs.length;

    console.log('📊 Stats:', { totalEarnings, pendingPayouts, completedRepairs });

    res.status(200).json({
      repairs,
      stats: {
        totalEarnings,
        pendingPayouts,
        completedRepairs
      }
    });
  } catch (err) {
    console.error('❌ Get technician earnings error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Technician: Set repair price
exports.setRepairPrice = async (req, res) => {
  try {
    const { repairId } = req.params;
    const { repairPrice } = req.body;
    const technicianId = req.user.userId;

    const repair = await RepairRequest.findById(repairId);
    if (!repair) {
      return res.status(404).json({ message: 'Repair request not found' });
    }

    if (repair.assignedTechnician.toString() !== technicianId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (!repairPrice || repairPrice <= 0) {
      return res.status(400).json({ message: 'Invalid repair price' });
    }

    repair.repairPrice = repairPrice;
    await repair.save();

    res.status(200).json({
      message: 'Repair price set successfully',
      repair
    });
  } catch (err) {
    console.error('Set repair price error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
