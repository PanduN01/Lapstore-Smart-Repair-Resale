// Environment variables are loaded in index.js via dotenv.config()
// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const RepairRequest = require('../models/RepairRequest'); // Standard top-level require, not lazy loading

// Create a new repair request
exports.createRepairRequest = async (req, res) => {
  try {
    const { fullName, email, laptopModel, serviceType, issueDescription, preferredDate } = req.body;

    const repairRequest = new RepairRequest({
      fullName,
      email,
      laptopModel,
      serviceType,
      issueDescription,
      preferredDate
    });

    await repairRequest.save();

    res.status(201).json({
      message: 'Repair request submitted successfully!',
      repairRequest
    });
  } catch (err) {
    console.error('Error creating repair request:', err);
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
