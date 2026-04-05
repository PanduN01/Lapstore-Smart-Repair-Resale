const RepairRequest = require('../models/RepairRequest');
const emailService = require('../services/emailService');

// Create a new repair request
exports.createRepairRequest = async (req, res) => {
  try {
    console.log('📝 Create Repair Request - Body:', req.body);
    console.log('📝 Create Repair Request - File:', req.file);
    console.log('📝 Create Repair Request - User:', req.user);
    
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

    // When 'Other' is selected, issueDescription is mandatory
    if (serviceType === 'Other' && (!issueDescription || issueDescription.trim() === '')) {
      return res.status(400).json({ message: 'Issue description is required when selecting "Other" service type' });
    }

    // Get video path if uploaded - store as /uploads/filename
    const issueVideo = req.file ? `/uploads/${req.file.filename}` : '';
    console.log('🎥 Video uploaded:', issueVideo);

    // Get userId from auth if available
    const userId = req.user ? req.user.userId : null;
    console.log('👤 User ID:', userId);

    const repairRequest = new RepairRequest({
      fullName,
      email,
      laptopModel,
      serviceType,
      issueDescription,
      preferredDate,
      issueVideo,
      userId,
      customerId: userId
    });

    await repairRequest.save();
    console.log('✅ Repair request saved:', repairRequest._id);

    // Send confirmation email
    try {
      const emailResult = await emailService.sendRepairConfirmation(
        fullName,
        email,
        repairRequest._id.toString(),
        {
          laptopModel,
          serviceType,
          issueDescription,
          preferredDate
        }
      );
      console.log('📧 Email sent:', emailResult.success);
    } catch (emailError) {
      console.error('⚠️ Email sending failed:', emailError.message);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      message: 'Repair request submitted successfully!',
      repairRequest
    });
  } catch (err) {
    console.error('❌ Error creating repair request:', err);
    console.error('❌ Error stack:', err.stack);
    res.status(500).json({ message: 'Failed to submit repair request', error: err.message });
  }
};

// Get all repair requests (for admin)
exports.getAllRepairRequests = async (req, res) => {
  try {
    const repairRequests = await RepairRequest.find().sort({ createdAt: -1 });
    res.status(200).json(repairRequests);
  } catch (err) {
    console.error('Error fetching repair requests:', err);
    res.status(500).json({ message: 'Failed to fetch repair requests', error: err.message });
  }
};

// Get single repair request by ID
exports.getRepairRequestById = async (req, res) => {
  try {
    const repairRequest = await RepairRequest.findById(req.params.id);
    if (!repairRequest) {
      return res.status(404).json({ message: 'Repair request not found' });
    }
    res.status(200).json(repairRequest);
  } catch (err) {
    console.error('Error fetching repair request:', err);
    res.status(500).json({ message: 'Failed to fetch repair request', error: err.message });
  }
};

// Get repair requests by email (for user dashboard)
exports.getRepairRequestsByEmail = async (req, res) => {
  try {
    const { email } = req.params;
    const repairRequests = await RepairRequest.find({ email }).sort({ createdAt: -1 });
    res.status(200).json(repairRequests);
  } catch (err) {
    console.error('Error fetching repair requests by email:', err);
    res.status(500).json({ message: 'Failed to fetch repair requests', error: err.message });
  }
};

// Update repair request status (for admin)
exports.updateRepairRequestStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const repairRequest = await RepairRequest.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    
    if (!repairRequest) {
      return res.status(404).json({ message: 'Repair request not found' });
    }
    
    res.status(200).json({
      message: 'Repair request status updated',
      repairRequest
    });
  } catch (err) {
    console.error('Error updating repair request:', err);
    res.status(500).json({ message: 'Failed to update repair request', error: err.message });
  }
};

// Technician update repair status
exports.updateRepairStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const technicianId = req.user._id;

    const repairRequest = await RepairRequest.findById(req.params.id);
    
    if (!repairRequest) {
      return res.status(404).json({ message: 'Repair request not found' });
    }

    // Verify the technician is assigned to this repair
    if (repairRequest.assignedTechnician && 
        repairRequest.assignedTechnician.toString() !== technicianId.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this repair request' });
    }

    // Update the status
    repairRequest.status = status;
    repairRequest.updatedAt = Date.now();
    await repairRequest.save();

    res.status(200).json({
      message: 'Repair status updated successfully',
      repairRequest
    });
  } catch (err) {
    console.error('Error updating repair status:', err);
    res.status(500).json({ message: 'Failed to update repair status', error: err.message });
  }
};

// Delete repair request (for admin)
exports.deleteRepairRequest = async (req, res) => {
  try {
    const repairRequest = await RepairRequest.findByIdAndDelete(req.params.id);
    if (!repairRequest) {
      return res.status(404).json({ message: 'Repair request not found' });
    }
    res.status(200).json({ message: 'Repair request deleted successfully' });
  } catch (err) {
    console.error('Error deleting repair request:', err);
    res.status(500).json({ message: 'Failed to delete repair request', error: err.message });
  }
};
