const User = require('../models/User');
const Laptop = require('../models/Laptop');
const RepairRequest = require('../models/RepairRequest');
const Order = require('../models/Order');
const { sendTechnicianApprovalEmail, sendTechnicianRejectionEmail } = require('../services/emailService');

// Get admin dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    console.log('📊 Fetching dashboard stats...');
    
    // Count customers (role: 'customer')
    const totalUsers = await User.countDocuments({ role: 'customer' });
    console.log('👥 Total Users:', totalUsers);
    
    // Count technicians (role: 'technician')
    const totalTechnicians = await User.countDocuments({ role: 'technician' });
    console.log('🔧 Total Technicians:', totalTechnicians);
    
    // Count all laptops
    const totalLaptops = await Laptop.countDocuments();
    console.log('💻 Total Laptops:', totalLaptops);
    
    // Count pending repairs
    const pendingRepairs = await RepairRequest.countDocuments({ status: 'Pending' });
    console.log('⏳ Pending Repairs:', pendingRepairs);
    
    // Count completed repairs
    const completedOrders = await RepairRequest.countDocuments({ status: 'Completed' });
    console.log('✅ Completed Orders:', completedOrders);

    const stats = {
      totalUsers,
      totalTechnicians,
      totalLaptops,
      pendingRepairs,
      completedOrders
    };
    
    console.log('📤 Sending stats:', stats);
    res.status(200).json(stats);
  } catch (err) {
    console.error('❌ Error fetching dashboard stats:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard statistics', error: err.message });
  }
};

// Get technician dashboard statistics
exports.getTechnicianStats = async (req, res) => {
  try {
    const technicianId = req.user._id;

    // Total repair requests assigned to this technician
    const totalRepairRequests = await RepairRequest.countDocuments({ 
      assignedTechnician: technicianId 
    });

    // Completed repairs by this technician
    const completedRepairs = await RepairRequest.countDocuments({ 
      assignedTechnician: technicianId,
      status: 'Completed'
    });

    // Get all repair requests for this technician
    const repairRequests = await RepairRequest.find({ 
      assignedTechnician: technicianId 
    }).sort({ createdAt: -1 });

    res.status(200).json({
      totalRepairRequests,
      completedRepairs,
      repairRequests
    });
  } catch (err) {
    console.error('Error fetching technician stats:', err);
    res.status(500).json({ message: 'Failed to fetch technician statistics', error: err.message });
  }
};

// Get all repair requests for technician
exports.getTechnicianRepairs = async (req, res) => {
  try {
    const technicianId = req.user._id;

    const repairRequests = await RepairRequest.find({ 
      assignedTechnician: technicianId 
    }).sort({ createdAt: -1 });

    res.status(200).json(repairRequests);
  } catch (err) {
    console.error('Error fetching technician repairs:', err);
    res.status(500).json({ message: 'Failed to fetch repair requests', error: err.message });
  }
};

// Get all pending technician requests
exports.getPendingTechnicianRequests = async (req, res) => {
  try {
    const technicians = await User.find({ 
      role: 'technician',
      requestStatus: 'pending',
      profileCompleted: true
    }).select('-password');

    res.status(200).json(technicians);
  } catch (err) {
    console.error('Error fetching pending technician requests:', err);
    res.status(500).json({ message: 'Failed to fetch pending requests', error: err.message });
  }
};

// Approve technician request
exports.approveTechnician = async (req, res) => {
  try {
    const { technicianId } = req.params;
    
    const technician = await User.findById(technicianId);
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    if (technician.role !== 'technician') {
      return res.status(400).json({ message: 'User is not a technician' });
    }
    
    if (technician.requestStatus !== 'pending') {
      return res.status(400).json({ message: 'Technician is not in pending status' });
    }
    
    // Update technician status
    technician.isApproved = true;
    technician.requestStatus = 'approved';
    await technician.save();
    
    // Send approval email
    try {
      await sendTechnicianApprovalEmail(technician.email);
    } catch (emailError) {
      console.error('Error sending approval email:', emailError);
    }
    
    res.status(200).json({ 
      message: 'Technician approved successfully',
      technician: {
        id: technician._id,
        name: technician.name,
        email: technician.email,
        isApproved: technician.isApproved,
        requestStatus: technician.requestStatus
      }
    });
  } catch (err) {
    console.error('Error approving technician:', err);
    res.status(500).json({ message: 'Failed to approve technician', error: err.message });
  }
};

// Reject technician request
exports.rejectTechnician = async (req, res) => {
  try {
    const { technicianId } = req.params;
    
    const technician = await User.findById(technicianId);
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    if (technician.role !== 'technician') {
      return res.status(400).json({ message: 'User is not a technician' });
    }
    
    if (technician.requestStatus !== 'pending') {
      return res.status(400).json({ message: 'Technician is not in pending status' });
    }
    
    // Update technician status
    technician.isApproved = false;
    technician.requestStatus = 'rejected';
    await technician.save();
    
    // Send rejection email
    try {
      await sendTechnicianRejectionEmail(technician.email);
    } catch (emailError) {
      console.error('Error sending rejection email:', emailError);
    }
    
    res.status(200).json({ 
      message: 'Technician rejected successfully',
      technician: {
        id: technician._id,
        name: technician.name,
        email: technician.email,
        isApproved: technician.isApproved,
        requestStatus: technician.requestStatus
      }
    });
  } catch (err) {
    console.error('Error rejecting technician:', err);
    res.status(500).json({ message: 'Failed to reject technician', error: err.message });
  }
};

// Get all approved technicians (for admin manage technicians)
exports.getAllTechnicians = async (req, res) => {
  try {
    const technicians = await User.find({ 
      role: 'technician',
      requestStatus: 'approved'
    }).select('-password').sort({ createdAt: -1 });

    res.status(200).json(technicians);
  } catch (err) {
    console.error('Error fetching technicians:', err);
    res.status(500).json({ message: 'Failed to fetch technicians', error: err.message });
  }
};

// Deactivate technician (admin action)
exports.deactivateTechnician = async (req, res) => {
  try {
    const { technicianId } = req.params;
    
    const technician = await User.findById(technicianId);
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    if (technician.role !== 'technician') {
      return res.status(400).json({ message: 'User is not a technician' });
    }
    
    // Deactivate technician
    technician.isApproved = false;
    technician.requestStatus = 'rejected';
    await technician.save();
    
    res.status(200).json({ 
      message: 'Technician deactivated successfully',
      technician: {
        id: technician._id,
        name: technician.name,
        email: technician.email,
        isApproved: technician.isApproved,
        requestStatus: technician.requestStatus
      }
    });
  } catch (err) {
    console.error('Error deactivating technician:', err);
    res.status(500).json({ message: 'Failed to deactivate technician', error: err.message });
  }
};
