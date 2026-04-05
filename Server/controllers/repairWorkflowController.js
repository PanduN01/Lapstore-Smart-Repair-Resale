const RepairRequest = require('../models/RepairRequest');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Payment = require('../models/Payment');
const emailService = require('../services/emailService');
const { emitToUser } = require('../services/socketService');

// Get assigned repair requests for technician (only those assigned by admin)
exports.getPendingRequests = async (req, res) => {
  try {
    const techId = req.user.userId;
    console.log('📝 Getting assigned requests for technician:', techId);
    
    const requests = await RepairRequest.find({ 
      assignedTechnician: techId,
      status: 'assigned'
    })
      .populate('userId', 'name email mobile')
      .populate('customerId', 'name email mobile')
      .sort({ createdAt: -1 });
    
    console.log('✅ Found assigned requests:', requests.length);
    res.json(requests);
  } catch (error) {
    console.error('❌ Get assigned requests error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get active repairs for technician
exports.getActiveRepairs = async (req, res) => {
  try {
    const technicianId = req.user.userId;
    console.log('🔧 Getting active repairs for technician:', technicianId);
    
    const requests = await RepairRequest.find({
      $or: [
        { technicianId },
        { assignedTechnician: technicianId }
      ],
      status: { $in: ['price_proposed', 'approved_by_user', 'technician_assigned', 'in_progress', 'diagnosed', 'repairing', 'repair_completed', 'completed_by_technician', 'awaiting_payment', 'payment_pending', 'payment_completed'] }
    })
      .populate('userId', 'name email mobile')
      .populate('customerId', 'name email mobile')
      .sort({ createdAt: -1 });
    
    console.log('✅ Found active repairs:', requests.length);
    res.json(requests);
  } catch (error) {
    console.error('❌ Get active repairs error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Technician proposes price
exports.proposePrice = async (req, res) => {
  try {
    console.log('\n========================================');
    console.log('📥 PROPOSE PRICE - REQUEST RECEIVED');
    console.log('========================================');
    console.log('📄 Request Params:', JSON.stringify(req.params, null, 2));
    console.log('📄 Request Body:', JSON.stringify(req.body, null, 2));
    console.log('👤 Technician ID:', req.user?.userId);
    console.log('========================================\n');
    
    const { requestId } = req.params;
    const { estimatedPrice, technicianMessage } = req.body;
    const technicianId = req.user.userId;

    console.log('🔍 Step 1: Validating price...');
    if (!estimatedPrice || estimatedPrice <= 0) {
      console.error('❌ Validation failed: Invalid price:', estimatedPrice);
      return res.status(400).json({ message: 'Valid price required' });
    }
    console.log('✅ Price validation passed:', estimatedPrice);

    console.log('\n🔍 Step 2: Finding repair request...');
    console.log('   - Request ID:', requestId);
    const request = await RepairRequest.findById(requestId).populate('userId');
    
    if (!request) {
      console.error('❌ Request not found:', requestId);
      return res.status(404).json({ message: 'Request not found' });
    }
    console.log('✅ Request found:');
    console.log('   - ID:', request._id);
    console.log('   - Status:', request.status);
    console.log('   - Laptop:', request.laptopModel);
    console.log('   - Customer:', request.fullName);
    console.log('   - Email:', request.email);

    console.log('\n🔍 Step 3: Checking request status...');
    if (request.status !== 'assigned') {
      console.error('❌ Request not in assigned status. Current status:', request.status);
      return res.status(400).json({ message: 'Request must be assigned before proposing price' });
    }
    console.log('✅ Status check passed');

    console.log('\n🔄 Step 4: Updating request...');
    request.status = 'price_proposed';
    request.estimatedPrice = estimatedPrice;
    request.technicianMessage = technicianMessage || '';
    request.technicianId = technicianId;
    request.assignedTechnician = technicianId;
    await request.save();
    console.log('✅ Request updated successfully');

    console.log('\n📨 Step 5: Creating notification...');
    const notificationUserId = request.userId || request.customerId;
    console.log('   - User ID:', notificationUserId);
    
    // CRITICAL FIX: Always ensure userId is set on repair request
    if (!notificationUserId) {
      console.warn('⚠️  No userId found, trying to find by email...');
      const user = await User.findOne({ email: request.email });
      if (user) {
        console.log('✅ User found by email:', user._id);
        console.log('🔄 Updating repair request with userId...');
        request.userId = user._id;
        request.customerId = user._id;
        await request.save();
        console.log('✅ Repair request updated with userId');
        
        const notification = new Notification({
          userId: user._id,
          repairRequestId: request._id,
          repairId: request._id,
          message: `Technician has accepted your repair request for ${request.laptopModel}. Estimated price: ₹${estimatedPrice}`,
          type: 'price_proposed',
          estimatedPrice,
          status: 'unread',
          isRead: false
        });
        await notification.save();
        console.log('✅ Notification created');
      } else {
        console.error('❌ Could not find user by email:', request.email);
        console.error('❌ CRITICAL: Cannot create notification without user!');
      }
    } else {
      const notification = new Notification({
        userId: notificationUserId,
        repairRequestId: request._id,
        repairId: request._id,
        message: `Technician has accepted your repair request for ${request.laptopModel}. Estimated price: ₹${estimatedPrice}`,
        type: 'price_proposed',
        estimatedPrice,
        status: 'unread',
        isRead: false
      });
      await notification.save();
      console.log('✅ Notification created');
    }

    console.log('\n📧 Step 6: Sending email...');
    if (request.email) {
      try {
        await emailService.sendRepairPriceProposal(
          request.email,
          request.fullName || 'Customer',
          request.laptopModel || 'Your laptop',
          request.issueDescription || 'Repair service',
          estimatedPrice,
          technicianMessage
        );
        console.log('✅ Email sent successfully');
      } catch (emailError) {
        console.error('⚠️  Email error (non-critical):', emailError.message);
      }
    } else {
      console.warn('⚠️  No email address found');
    }

    console.log('\n⚡ Step 7: Emitting socket event...');
    try {
      emitToUser(notificationUserId || request.userId || request.customerId, 'new_message', {
        type: 'price_proposed',
        repairId: request._id,
        message: `Technician has accepted your repair request for ${request.laptopModel}`,
        estimatedPrice
      });
      console.log('✅ Socket event emitted');
    } catch (socketError) {
      console.error('⚠️  Socket error (non-critical):', socketError.message);
    }

    console.log('\n========================================');
    console.log('✅ PROPOSE PRICE - SUCCESS');
    console.log('========================================\n');

    res.json({ message: 'Price proposed successfully', request });
  } catch (error) {
    console.log('\n========================================');
    console.error('❌ PROPOSE PRICE - ERROR');
    console.log('========================================');
    console.error('❌ Error Message:', error.message);
    console.error('❌ Error Stack:', error.stack);
    console.log('========================================\n');
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Technician rejects assigned request → goes back to pending for admin reassignment
exports.rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await RepairRequest.findById(requestId);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Reset to pending (unassigned) so admin can reassign
    request.status = 'pending';
    request.assignedTechnician = null;
    request.technicianId = null;
    await request.save();

    console.log('🔄 Technician rejected assigned request, returned to pending:', requestId);
    res.json({ message: 'Request rejected and returned to admin for reassignment', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// User accepts repair
exports.acceptRepair = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user.userId;

    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'price_proposed') {
      return res.status(400).json({ message: 'Cannot approve this request' });
    }

    request.status = 'approved_by_user';
    request.repairPrice = request.estimatedPrice;
    await request.save();

    res.json({ message: 'Repair approved successfully', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// User cancels repair
exports.cancelRepair = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await RepairRequest.findById(requestId);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    request.status = 'cancelled';
    await request.save();

    res.json({ message: 'Repair cancelled', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update repair status (technician)
exports.updateRepairStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status } = req.body;
    const technicianId = req.user.userId;

    const validTransitions = {
      'approved_by_user': 'in_progress',
      'in_progress': 'diagnosed',
      'diagnosed': 'repairing',
      'repairing': 'completed_by_technician',
      'completed_by_technician': 'payment_pending'
    };

    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const repairTechId = (request.technicianId || request.assignedTechnician || '').toString();
    if (!repairTechId || repairTechId !== technicianId) {
      console.log('❌ Auth check failed - repairTechId:', repairTechId, 'technicianId:', technicianId);
      return res.status(403).json({ message: 'Not authorized' });
    }

    console.log('🔄 Status transition:', request.status, '→', status);
    if (validTransitions[request.status] !== status) {
      console.log('❌ Invalid transition - current:', request.status, 'requested:', status, 'expected:', validTransitions[request.status]);
      return res.status(400).json({ message: 'Invalid status transition' });
    }

    request.status = status;
    await request.save();

    // Send success response immediately
    res.json({ message: 'Status updated successfully', request });

    // Create notification (best-effort, don't block response)
    try {
      const statusMessages = {
        'in_progress': 'Your laptop repair has been started by the technician.',
        'diagnosed': 'Your laptop has been diagnosed. The technician has identified the issue and will begin repairs soon.',
        'repairing': 'Your laptop is now being repaired by the technician.',
        'completed_by_technician': 'Your laptop repair has been completed. Please proceed to payment.'
      };

      const recipientId = request.userId || request.customerId;
      if (statusMessages[status] && recipientId) {
        const notification = new Notification({
          userId: recipientId,
          repairRequestId: request._id,
          repairId: request._id,
          message: statusMessages[status],
          type: status === 'completed_by_technician' ? 'payment_required' : 'repair_update',
          estimatedPrice: request.repairPrice,
          status: 'unread',
          isRead: false
        });
        await notification.save();

        emitToUser(recipientId, 'repair_status_updated', {
          repairId: request._id,
          status,
          message: statusMessages[status]
        });
      }
    } catch (notifError) {
      console.error('⚠️ Notification failed (status was updated):', notifError.message);
    }
  } catch (error) {
    console.error('❌ updateRepairStatus error:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Technician marks repair as completed
exports.markRepairCompleted = async (req, res) => {
  try {
    console.log('\n========================================');
    console.log('🔧 MARK REPAIR COMPLETED - START');
    console.log('========================================');
    console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
    console.log('👤 Technician ID:', req.user.userId);
    
    const { repairId } = req.body;
    const technicianId = req.user.userId;

    if (!repairId) {
      console.error('❌ FAILED: Repair ID missing');
      return res.status(400).json({ message: 'Repair ID missing' });
    }

    console.log('\n🔍 STEP 1: Finding repair request...');
    const repair = await RepairRequest.findById(repairId);

    if (!repair) {
      console.error('❌ FAILED: Repair request not found:', repairId);
      return res.status(404).json({ message: 'Repair request not found' });
    }

    console.log('✅ Repair found:');
    console.log('   - ID:', repair._id);
    console.log('   - Status:', repair.status);
    console.log('   - Laptop:', repair.laptopModel);
    console.log('   - Price:', repair.repairPrice || repair.estimatedPrice);
    console.log('   - userId:', repair.userId);
    console.log('   - customerId:', repair.customerId);
    console.log('   - email:', repair.email);

    if (repair.technicianId && repair.technicianId.toString() !== technicianId) {
      console.error('❌ FAILED: Not authorized - Technician mismatch');
      return res.status(403).json({ message: 'Not authorized' });
    }

    console.log('\n🔄 STEP 2: Updating repair status...');
    console.log('   - Old status:', repair.status);
    repair.status = 'completed_by_technician';
    repair.paymentStatus = 'pending';
    await repair.save();
    console.log('✅ Status updated:');
    console.log('   - New status:', repair.status);
    console.log('   - Payment status:', repair.paymentStatus);

    console.log('\n🔍 STEP 3: Finding user...');
    let user = null;
    let userId = repair.userId || repair.customerId;
    
    if (userId) {
      console.log('   - Trying user lookup by ID:', userId);
      user = await User.findById(userId);
      if (user) {
        console.log('   ✅ User found by ID');
      }
    }
    
    if (!user && repair.email) {
      console.log('   - User not found by ID, trying email:', repair.email);
      user = await User.findOne({ email: repair.email });
      
      if (user) {
        console.log('   ✅ User found by email');
        console.log('   - Updating repair with userId...');
        repair.userId = user._id;
        repair.customerId = user._id;
        await repair.save();
        console.log('   ✅ Repair updated with userId');
      }
    }

    if (!user) {
      console.error('\n❌ CRITICAL ERROR: No user found for repair');
      console.error('   - userId:', repair.userId);
      console.error('   - customerId:', repair.customerId);
      console.error('   - email:', repair.email);
      console.error('\n⚠️  Repair status was updated but notifications cannot be sent!');
      return res.status(400).json({ 
        success: false,
        message: 'User not found for this repair. Status updated but notifications not sent.' 
      });
    }

    console.log('\n✅ User details:');
    console.log('   - ID:', user._id);
    console.log('   - Name:', user.name);
    console.log('   - Email:', user.email);

    console.log('\n📝 STEP 4: Creating notification...');
    let notificationCreated = false;
    try {
      const notificationData = {
        userId: user._id,
        repairRequestId: repair._id,
        repairId: repair._id,
        type: 'repair_completed',
        message: `Your laptop repair has been completed. Please proceed with payment of ₹${repair.repairPrice || repair.estimatedPrice}.`,
        status: 'unread',
        isRead: false,
        estimatedPrice: repair.repairPrice || repair.estimatedPrice
      };
      
      console.log('   - Notification data:', JSON.stringify(notificationData, null, 2));
      
      const notification = await Notification.create(notificationData);
      notificationCreated = true;
      
      console.log('✅ Notification created successfully!');
      console.log('   - Notification ID:', notification._id);
      console.log('   - Type:', notification.type);
      console.log('   - Status:', notification.status);
      console.log('   - Message:', notification.message);
    } catch (notifError) {
      console.error('\n❌ Notification creation FAILED:');
      console.error('   - Error:', notifError.message);
      console.error('   - Stack:', notifError.stack);
    }

    console.log('\n📧 STEP 5: Sending email...');
    let emailSent = false;
    try {
      console.log('   - To:', user.email);
      console.log('   - Name:', user.name || repair.fullName || 'Customer');
      console.log('   - Repair ID:', repair._id.toString());
      console.log('   - Price:', repair.repairPrice || repair.estimatedPrice);
      console.log('   - Laptop:', repair.laptopModel);
      
      await emailService.sendRepairCompletionEmail(
        user.name || repair.fullName || 'Customer',
        user.email,
        repair._id.toString(),
        repair.repairPrice || repair.estimatedPrice,
        repair.laptopModel
      );
      emailSent = true;
      
      console.log('✅ Email sent successfully!');
    } catch (emailError) {
      console.error('\n❌ Email sending FAILED:');
      console.error('   - Error:', emailError.message);
      console.error('   - Stack:', emailError.stack);
    }

    console.log('\n⚡ STEP 6: Emitting socket event...');
    let socketEmitted = false;
    try {
      emitToUser(user._id, 'repair_completed', {
        repairId: repair._id,
        message: 'Your laptop repair has been completed',
        amount: repair.repairPrice || repair.estimatedPrice
      });
      socketEmitted = true;
      console.log('✅ Socket event emitted successfully!');
    } catch (socketError) {
      console.error('\n⚠️  Socket emit FAILED:');
      console.error('   - Error:', socketError.message);
    }

    console.log('\n========================================');
    console.log('✅ MARK REPAIR COMPLETED - SUMMARY');
    console.log('========================================');
    console.log('✅ Repair status updated: YES');
    console.log(notificationCreated ? '✅ Notification created: YES' : '❌ Notification created: NO');
    console.log(emailSent ? '✅ Email sent: YES' : '❌ Email sent: NO');
    console.log(socketEmitted ? '✅ Socket emitted: YES' : '⚠️  Socket emitted: NO');
    console.log('========================================\n');

    res.json({
      success: true,
      message: 'Repair marked as completed',
      details: {
        statusUpdated: true,
        notificationCreated,
        emailSent,
        socketEmitted
      }
    });
  } catch (error) {
    console.error('\n========================================');
    console.error('❌ MARK REPAIR COMPLETED - FATAL ERROR');
    console.error('========================================');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('========================================\n');
    res.status(500).json({ message: 'Server error updating status', error: error.message });
  }
};

// Get user bookings
exports.getUserBookings = async (req, res) => {
  try {
    const userId = req.user.userId;
    const bookings = await RepairRequest.find({
      $or: [{ userId }, { customerId: userId }],
      status: { $in: ['approved_by_user', 'in_progress', 'diagnosed', 'repairing', 'repair_completed', 'completed_by_technician', 'awaiting_payment', 'payment_pending', 'paid', 'payment_completed', 'repair_closed', 'closed'] }
    })
      .populate('technicianId', 'name email mobile')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all repairs (admin)
exports.getAllRepairs = async (req, res) => {
  try {
    const repairs = await RepairRequest.find()
      .populate('userId', 'name email mobile')
      .populate('technicianId', 'name email mobile')
      .populate('assignedTechnician', 'name email mobile skills')
      .sort({ createdAt: -1 });
    res.json(repairs);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Admin: Get pending (unassigned) repair requests
exports.getPendingRepairsForAdmin = async (req, res) => {
  try {
    const repairs = await RepairRequest.find({ status: 'pending' })
      .populate('userId', 'name email mobile')
      .populate('customerId', 'name email mobile')
      .sort({ createdAt: -1 });
    res.json(repairs);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Admin: Get list of approved technicians for assignment dropdown
exports.getApprovedTechnicians = async (req, res) => {
  try {
    const technicians = await User.find({
      role: 'technician',
      isApproved: true,
      requestStatus: 'approved'
    }).select('name email skills yearsOfExperience');
    
    // For each technician, count active repairs
    const techsWithLoad = await Promise.all(technicians.map(async (tech) => {
      const activeCount = await RepairRequest.countDocuments({
        $or: [{ technicianId: tech._id }, { assignedTechnician: tech._id }],
        status: { $in: ['assigned', 'price_proposed', 'approved_by_user', 'in_progress', 'diagnosed', 'repairing'] }
      });
      return {
        _id: tech._id,
        name: tech.name,
        email: tech.email,
        skills: tech.skills,
        experience: tech.yearsOfExperience,
        activeRepairs: activeCount
      };
    }));
    
    res.json(techsWithLoad);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Admin: Assign technician to repair request
exports.assignTechnicianToRepair = async (req, res) => {
  try {
    const { repairId, technicianId } = req.body;
    
    if (!repairId || !technicianId) {
      return res.status(400).json({ message: 'Repair ID and Technician ID are required' });
    }
    
    const repair = await RepairRequest.findById(repairId);
    if (!repair) {
      return res.status(404).json({ message: 'Repair request not found' });
    }
    
    if (repair.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending requests can be assigned' });
    }
    
    const technician = await User.findById(technicianId);
    if (!technician || technician.role !== 'technician' || !technician.isApproved) {
      return res.status(400).json({ message: 'Invalid or unapproved technician' });
    }
    
    // Assign technician
    repair.assignedTechnician = technicianId;
    repair.technicianId = technicianId;
    repair.status = 'assigned';
    await repair.save();
    
    // Notify technician
    try {
      const notification = new Notification({
        userId: technicianId,
        repairRequestId: repair._id,
        repairId: repair._id,
        message: `Admin assigned you a new repair: ${repair.serviceType} for ${repair.laptopModel}`,
        type: 'repair_assigned',
        status: 'unread',
        isRead: false
      });
      await notification.save();
      emitToUser(technicianId, 'new_message', {
        type: 'repair_assigned',
        repairId: repair._id,
        message: `You have been assigned a new repair request`
      });
    } catch (notifErr) {
      console.error('Notification failed:', notifErr.message);
    }
    
    console.log(`✅ Admin assigned technician ${technician.name} to repair ${repair._id}`);
    res.json({ 
      message: `Technician ${technician.name} assigned successfully`,
      repair 
    });
  } catch (error) {
    console.error('❌ Assign technician error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Mark payment as paid (after payment gateway)
exports.markAsPaid = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { paymentId, paymentMethod } = req.body;

    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'awaiting_payment' && request.status !== 'completed_by_technician') {
      return res.status(400).json({ message: 'Payment not required' });
    }

    request.status = 'payment_completed';
    request.paymentStatus = 'paid';
    request.paymentId = paymentId;
    request.paymentMethod = paymentMethod;
    request.paymentDate = new Date();
    
    // Calculate earnings
    const platformFeePercent = 0.2; // 20%
    request.platformFee = request.repairPrice * platformFeePercent;
    request.technicianEarnings = request.repairPrice - request.platformFee;
    
    await request.save();

    res.json({ message: 'Payment successful', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Complete repair payment
exports.completeRepairPayment = async (req, res) => {
  try {
    console.log('\n========================================');
    console.log('💳 COMPLETE REPAIR PAYMENT - START');
    console.log('========================================');
    
    const { repairId, paymentMethod, paymentId } = req.body;
    const userId = req.user.userId;

    console.log('📝 Request data:');
    console.log('   - repairId:', repairId);
    console.log('   - userId:', userId);
    console.log('   - paymentMethod:', paymentMethod);
    console.log('   - paymentId:', paymentId);

    if (!repairId) {
      console.error('❌ Repair ID missing');
      return res.status(400).json({ message: 'Repair ID is required' });
    }

    console.log('\n🔍 Finding repair...');
    const repair = await RepairRequest.findById(repairId)
      .populate('technicianId', 'name')
      .populate('assignedTechnician', 'name');

    if (!repair) {
      console.error('❌ Repair not found:', repairId);
      return res.status(404).json({ message: 'Repair not found' });
    }

    console.log('✅ Repair found:');
    console.log('   - ID:', repair._id);
    console.log('   - Status:', repair.status);
    console.log('   - Laptop:', repair.laptopModel);
    console.log('   - repairPrice:', repair.repairPrice);
    console.log('   - estimatedPrice:', repair.estimatedPrice);
    console.log('   - paymentStatus:', repair.paymentStatus);

    // Ensure repairPrice is set
    if (!repair.repairPrice && repair.estimatedPrice) {
      console.log('⚠️  repairPrice not set, using estimatedPrice');
      repair.repairPrice = repair.estimatedPrice;
    }

    if (!repair.repairPrice || repair.repairPrice <= 0) {
      console.error('❌ Invalid repair price:', repair.repairPrice);
      return res.status(400).json({ message: 'Repair price not set' });
    }

    console.log('\n🔄 Updating repair status...');
    repair.paymentStatus = 'paid';
    repair.status = 'payment_completed';
    repair.paymentMethod = paymentMethod || 'Razorpay';
    repair.paymentId = paymentId || `PAY_${Date.now()}`;
    repair.paymentDate = new Date();

    // Calculate earnings
    const platformFeePercent = 0.2;
    repair.platformFee = repair.repairPrice * platformFeePercent;
    repair.technicianEarnings = repair.repairPrice - repair.platformFee;

    await repair.save();
    console.log('✅ Repair payment status updated');
    console.log('   - New status:', repair.status);
    console.log('   - Payment status:', repair.paymentStatus);
    console.log('   - Payment method:', repair.paymentMethod);
    console.log('   - Payment ID:', repair.paymentId);

    // Create payment record - CRITICAL: Always create payment record
    const technician = repair.assignedTechnician || repair.technicianId;
    const transactionId = paymentId || `TXN_${Date.now()}`;
    
    console.log('\n💾 Creating payment record...');
    console.log('   - userId:', userId);
    console.log('   - repairId:', repair._id);
    console.log('   - amount:', repair.repairPrice);
    console.log('   - transactionId:', transactionId);
    console.log('   - paymentMethod:', paymentMethod || 'Razorpay');
    
    const paymentRecord = await Payment.create({
      userId: userId,
      repairId: repair._id,
      paymentType: 'repair',
      amount: repair.repairPrice,
      paymentMethod: paymentMethod || 'Razorpay',
      paymentStatus: 'paid',
      transactionId: transactionId,
      laptopName: repair.laptopModel || 'N/A',
      serviceType: repair.serviceType || 'Repair Service',
      technicianName: technician ? technician.name : 'N/A'
    });
    
    console.log('✅ Payment record created successfully!');
    console.log('   - Payment ID:', paymentRecord._id);
    console.log('   - Transaction ID:', paymentRecord.transactionId);
    console.log('   - Amount:', paymentRecord.amount);

    // Emit socket event to technician
    try {
      emitToUser(repair.technicianId, 'payment_confirmed', {
        repairId: repair._id,
        amount: repair.technicianEarnings,
        message: 'Customer has completed payment'
      });
      console.log('✅ Socket event emitted to technician');
    } catch (socketError) {
      console.error('⚠️  Socket error (non-critical):', socketError.message);
    }

    console.log('\n========================================');
    console.log('✅ COMPLETE REPAIR PAYMENT - SUCCESS');
    console.log('========================================\n');

    res.json({
      success: true,
      message: 'Payment completed successfully',
      paymentId: paymentRecord._id,
      repair: {
        id: repair._id,
        status: repair.status,
        paymentStatus: repair.paymentStatus
      }
    });
  } catch (error) {
    console.error('\n========================================');
    console.error('❌ COMPLETE REPAIR PAYMENT - ERROR');
    console.error('========================================');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('========================================\n');
    res.status(500).json({ message: 'Payment error', error: error.message });
  }
};

// Get technician earnings
exports.getTechnicianEarnings = async (req, res) => {
  try {
    const technicianId = req.user.userId;
    
    const repairs = await RepairRequest.find({
      technicianId,
      paymentStatus: 'paid'
    });

    const totalEarnings = repairs.reduce((sum, r) => sum + (r.technicianEarnings || 0), 0);
    const pendingPayout = repairs.filter(r => r.payoutStatus === 'pending').reduce((sum, r) => sum + (r.technicianEarnings || 0), 0);
    const completedPayout = repairs.filter(r => r.payoutStatus === 'paid').reduce((sum, r) => sum + (r.technicianEarnings || 0), 0);

    res.json({
      totalEarnings,
      pendingPayout,
      completedPayout,
      repairs
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Admin: Update payout status
exports.updatePayoutStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { payoutStatus } = req.body;

    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    request.payoutStatus = payoutStatus;
    request.technicianPayoutStatus = payoutStatus;
    if (payoutStatus === 'paid') {
      request.status = 'repair_closed';
    }
    await request.save();

    res.json({ message: 'Payout status updated', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Admin: Pay technician
exports.payTechnician = async (req, res) => {
  try {
    const { repairId } = req.body;

    const repair = await RepairRequest.findById(repairId);
    if (!repair) {
      return res.status(404).json({ message: 'Repair not found' });
    }

    if (repair.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'Customer payment not received yet' });
    }

    repair.technicianPayoutStatus = 'paid';
    repair.payoutStatus = 'paid';
    repair.status = 'repair_closed';
    await repair.save();

    res.json({
      success: true,
      message: 'Technician paid successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Alternative propose price endpoint (for /api/repair/propose-price)
exports.proposePriceAlt = async (req, res) => {
  try {
    console.log('PRICE REQUEST:', req.body);
    console.log('Technician ID:', req.user.userId);
    
    const { repairId, estimatedPrice, technicianMessage } = req.body;
    const technicianId = req.user.userId;

    if (!repairId || !estimatedPrice) {
      return res.status(400).json({ success: false, message: 'Missing data' });
    }

    if (estimatedPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Valid price required' });
    }

    console.log('Finding repair request:', repairId);
    const request = await RepairRequest.findById(repairId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Repair request not found' });
    }

    console.log('Repair request found:', { id: request._id, userId: request.userId, customerId: request.customerId, email: request.email });

    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request already processed' });
    }

    // Update repair request
    console.log('Updating repair request with price:', estimatedPrice);
    request.status = 'price_proposed';
    request.estimatedPrice = estimatedPrice;
    request.technicianMessage = technicianMessage || '';
    request.technicianId = technicianId;
    request.assignedTechnician = technicianId;
    await request.save();
    console.log('Repair request saved successfully');

    // Determine userId for notification
    const notificationUserId = request.userId || request.customerId;
    console.log('Creating notification for user:', notificationUserId);

    if (!notificationUserId) {
      console.error('WARNING: No userId found for notification. Using email fallback.');
      // Try to find user by email
      const user = await User.findOne({ email: request.email });
      if (user) {
        console.log('Found user by email:', user._id);
        console.log('Updating repair request with userId...');
        request.userId = user._id;
        request.customerId = user._id;
        await request.save();
        console.log('Repair request updated with userId');
        
        // Create notification with found user
        const notification = new Notification({
          userId: user._id,
          repairRequestId: request._id,
          repairId: request._id,
          message: `Technician has accepted your repair request for ${request.laptopModel}. Estimated price: ₹${estimatedPrice}`,
          type: 'price_proposed',
          estimatedPrice,
          status: 'unread',
          isRead: false
        });
        await notification.save();
        console.log('Notification created successfully');
      } else {
        console.error('ERROR: Could not find user by email:', request.email);
      }
    } else {
      // Create notification for user
      const notification = new Notification({
        userId: notificationUserId,
        repairRequestId: request._id,
        repairId: request._id,
        message: `Technician has accepted your repair request for ${request.laptopModel}. Estimated price: ₹${estimatedPrice}`,
        type: 'price_proposed',
        estimatedPrice,
        status: 'unread',
        isRead: false
      });
      await notification.save();
      console.log('Notification created successfully');
    }

    // Send email
    if (request.email) {
      try {
        console.log('Sending email to:', request.email);
        await emailService.sendRepairPriceProposal(
          request.email,
          request.fullName || 'Customer',
          request.laptopModel || 'Your laptop',
          request.issueDescription || 'Repair service',
          estimatedPrice,
          technicianMessage
        );
        console.log('Email sent successfully');
      } catch (emailError) {
        console.error('Email error:', emailError);
      }
    }

    console.log('Returning success response');
    return res.status(200).json({ 
      success: true,
      message: 'Repair price proposed successfully'
    });
  } catch (error) {
    console.error('Propose price error:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Error proposing repair price',
      error: error.message 
    });
  }
};

// Fix missing notifications for already completed repairs (ONE-TIME RECOVERY)
exports.sendMissingPaymentNotifications = async (req, res) => {
  try {
    console.log('Running notification recovery...');

    const repairs = await RepairRequest.find({
      status: { $in: ['completed_by_technician', 'completed_waiting_payment'] }
    }).populate('userId');

    let notificationsSent = 0;
    let emailsSent = 0;

    for (const repair of repairs) {
      let user = repair.userId;

      // If no userId, try to find user by email
      if (!user && repair.email) {
        user = await User.findOne({ email: repair.email });
      }

      if (!user) {
        console.log('No user found for repair:', repair._id);
        continue;
      }

      const existingNotification = await Notification.findOne({
        repairId: repair._id,
        type: 'repair_completed'
      });

      if (existingNotification) {
        console.log('Notification already exists for:', repair._id);
        continue;
      }

      await Notification.create({
        userId: user._id,
        repairId: repair._id,
        type: 'repair_completed',
        message: `Your laptop repair has been completed. Please proceed with payment of ₹${repair.estimatedPrice}.`,
        isRead: false
      });

      notificationsSent++;

      try {
        await emailService.sendRepairCompletionEmail(
          user.name || repair.fullName || 'Customer',
          user.email,
          repair._id.toString(),
          repair.repairPrice || repair.estimatedPrice,
          repair.laptopModel
        );
        emailsSent++;
      } catch (error) {
        console.error('Email failed:', error);
      }
    }

    res.json({
      success: true,
      notificationsSent,
      emailsSent
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
