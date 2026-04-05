const RepairRequest = require('../models/RepairRequest');
const Notification = require('../models/Notification');
const User = require('../models/User'); // Moved to top-level to avoid lazy loading
const { sendRepairPriceProposalEmail, sendNewRepairRequestAdminEmail } = require('../services/emailService');

// User: Book repair request
exports.bookRepair = async (req, res) => {
  try {
    console.log('📝 Book Repair Request - Body:', req.body);
    console.log('📝 Book Repair Request - Files:', req.files);
    console.log('📝 Book Repair Request - User:', req.user);
    
    const { fullName, email, laptopModel, serviceType, issueDescription, preferredDate } = req.body;
    
    // Validate base required fields
    if (!fullName || !email || !laptopModel || !serviceType || !preferredDate) {
      console.error('❌ Missing required fields');
      return res.status(400).json({ 
        message: 'All required fields must be filled',
        missing: {
          fullName: !fullName,
          email: !email,
          laptopModel: !laptopModel,
          serviceType: !serviceType,
          preferredDate: !preferredDate
        }
      });
    }

    // When 'Other' is selected, issueDescription and video are mandatory
    if (serviceType === 'Other') {
      if (!issueDescription || issueDescription.trim() === '') {
        return res.status(400).json({ message: 'Issue description is required when selecting "Other" service type' });
      }
      if (!req.files?.video?.[0]) {
        return res.status(400).json({ message: 'A video showing the issue is required when selecting "Other" service type' });
      }
    }
    
    // Process uploaded files
    const issueImages = req.files?.images?.map(file => `/uploads/${file.filename}`) || [];
    const issueVideo = req.files?.video?.[0] ? `/uploads/${req.files.video[0].filename}` : '';
    
    console.log('📸 Images:', issueImages);
    console.log('🎥 Video:', issueVideo);

    const repairRequest = new RepairRequest({
      fullName,
      email,
      laptopModel,
      serviceType,
      issueDescription,
      preferredDate,
      issueImages,
      issueVideo,
      customerId: req.user?.userId || null,
      userId: req.user?.userId || null,
      status: 'pending'
    });

    await repairRequest.save();
    console.log('✅ Repair request saved:', repairRequest._id);
    
    // Notify admin via email (non-blocking)
    try {
      console.log('📧 Sending admin notification email...');
      await sendNewRepairRequestAdminEmail(repairRequest);
      console.log('✅ Admin notification email sent');
    } catch (emailErr) { console.error('❌ Admin email failed:', emailErr.message, emailErr.stack); }
    
    res.status(201).json({ 
      message: 'Repair request submitted successfully', 
      repairRequest 
    });
  } catch (error) {
    console.error('❌ Book repair error:', error);
    console.error('❌ Error stack:', error.stack);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.keys(error.errors).map(key => ({
        field: key,
        message: error.errors[key].message
      }));
      return res.status(400).json({ 
        message: 'Validation error', 
        errors 
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to submit repair request', 
      error: error.message 
    });
  }
};

// Technician: Get pending repair requests
exports.getPendingRepairRequests = async (req, res) => {
  try {
    const requests = await RepairRequest.find({ status: 'pending' })
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Technician: Get approved repair requests (approved_by_user, in_progress)
exports.getApprovedRepairRequests = async (req, res) => {
  try {
    const technicianId = req.user.userId;
    const requests = await RepairRequest.find({ 
      technicianId: technicianId,
      status: { $in: ['approved_by_user', 'in_progress'] }
    })
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Technician: Propose price and accept request
exports.proposePrice = async (req, res) => {
  try {
    console.log('💰 Propose Price - Repair ID:', req.params.id);
    console.log('💰 Propose Price - Technician ID:', req.user.userId);
    console.log('💰 Propose Price - Request Body:', req.body);

    const { id } = req.params;
    const { estimatedPrice, technicianMessage } = req.body;
    const technicianId = req.user.userId;

    if (!estimatedPrice || estimatedPrice <= 0) {
      return res.status(400).json({ message: 'Valid estimated price required' });
    }

    const request = await RepairRequest.findById(id).populate('customerId', 'name email');
    if (!request) {
      console.error('❌ Repair request not found:', id);
      return res.status(404).json({ message: 'Request not found' });
    }

    console.log('✅ Repair request found:', { id: request._id, status: request.status, customerId: request.customerId, userId: request.userId });

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request already processed' });
    }

    request.status = 'price_proposed';
    request.estimatedPrice = estimatedPrice;
    request.technicianMessage = technicianMessage || '';
    request.technicianId = technicianId;
    request.assignedTechnician = technicianId;
    await request.save();
    console.log('✅ Repair request updated successfully');

    // Determine userId for notification
    let notificationUserId = request.customerId || request.userId;
    
    // If no userId found, try to find user by email
    if (!notificationUserId && request.email) {
      console.log('⚠️ No userId in repair request, looking up user by email:', request.email);
      // User model is now imported at top-level (line 3)
      const user = await User.findOne({ email: request.email });
      if (user) {
        notificationUserId = user._id;
        // Update repair request with userId
        request.customerId = user._id;
        request.userId = user._id;
        await request.save();
        console.log('✅ Found user and updated repair request with userId:', user._id);
      }
    }
    
    if (!notificationUserId) {
      console.error('❌ ERROR: Cannot create notification - No userId found');
      console.error('Repair Request Details:', {
        id: request._id,
        email: request.email,
        customerId: request.customerId,
        userId: request.userId
      });
    } else {
      // Create notification for user
      try {
        const notification = await Notification.create({
          userId: notificationUserId,
          repairRequestId: request._id,
          repairId: request._id,
          message: `Your repair request for ${request.laptopModel} has been accepted. Estimated price: ₹${estimatedPrice}`,
          type: 'price_proposed',
          status: 'unread',
          isRead: false,
          estimatedPrice: estimatedPrice
        });
        console.log('✅ Notification created successfully:', notification._id);
      } catch (notifError) {
        console.error('❌ Notification creation failed:', notifError.message);
        console.error('Notification error stack:', notifError.stack);
      }
    }

    // Send email notification (non-blocking)
    let emailToSend = request.email;
    let nameToSend = request.fullName;
    
    // If we found the user, use their email from User model
    if (notificationUserId) {
      try {
        // User model is now imported at top-level (line 3)
        const user = await User.findById(notificationUserId);
        if (user && user.email) {
          emailToSend = user.email;
          nameToSend = user.name || request.fullName;
          console.log('📧 Using user email from database:', emailToSend);
        }
      } catch (userError) {
        console.log('⚠️ Could not fetch user email, using repair request email');
      }
    }
    
    if (emailToSend) {
      console.log('📧 Attempting to send email to:', emailToSend);
      console.log('📧 Email details:', {
        name: nameToSend,
        laptop: request.laptopModel,
        issue: request.issueDescription,
        price: estimatedPrice,
        message: technicianMessage
      });
      
      try {
        await sendRepairPriceProposalEmail(
          emailToSend,
          nameToSend,
          request.laptopModel,
          request.issueDescription,
          estimatedPrice,
          technicianMessage || ''
        );
        console.log('✅ Email sent successfully to:', emailToSend);
      } catch (emailError) {
        console.error('❌ Email sending failed (non-critical):', emailError.message);
        console.error('❌ Email error stack:', emailError.stack);
        console.error('❌ Email config check:', {
          EMAIL_USER: process.env.EMAIL_USER ? 'Set' : 'Not Set',
          EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'Not Set'
        });
      }
    } else {
      console.error('❌ No email address found to send notification');
    }

    res.json({ 
      success: true,
      message: 'Price proposed successfully', 
      request 
    });
  } catch (error) {
    console.error('❌ Propose price error:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Technician: Reject request
exports.rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    
    const request = await RepairRequest.findById(id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    request.status = 'cancelled';
    await request.save();

    res.json({ message: 'Request rejected', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// User: Get my repair bookings (all statuses)
exports.getMyRepairBookings = async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log('🔍 Getting bookings for user:', userId);
    
    // Check both customerId and userId fields for backward compatibility
    const requests = await RepairRequest.find({ 
      $or: [
        { customerId: userId },
        { userId: userId }
      ]
    })
      .populate('technicianId', 'name email')
      .populate('assignedTechnician', 'name email')
      .sort({ createdAt: -1 });
      
    console.log('📦 Found bookings:', requests.length);
    console.log('📊 Bookings details:', requests.map(r => ({
      id: r._id,
      status: r.status,
      paymentStatus: r.paymentStatus,
      repairPrice: r.repairPrice
    })));
    
    res.json(requests);
  } catch (error) {
    console.error('❌ Error getting bookings:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// User: Approve repair
exports.approveRepair = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const request = await RepairRequest.findById(id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.customerId.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (request.status !== 'price_proposed') {
      return res.status(400).json({ message: 'Cannot approve this request' });
    }

    request.status = 'approved_by_user';
    request.repairPrice = request.estimatedPrice;
    await request.save();

    // Mark notification as read
    await Notification.updateMany(
      { repairRequestId: id, userId: userId },
      { status: 'read' }
    );

    res.json({ message: 'Repair approved', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// User: Cancel repair
exports.cancelRepair = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const request = await RepairRequest.findById(id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.customerId.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    request.status = 'cancelled';
    await request.save();

    // Mark notification as read
    await Notification.updateMany(
      { repairRequestId: id, userId: userId },
      { status: 'read' }
    );

    res.json({ message: 'Repair cancelled', request });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
