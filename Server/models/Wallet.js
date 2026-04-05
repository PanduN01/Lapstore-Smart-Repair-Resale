const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['credit', 'debit', 'withdrawal_request', 'withdrawal_processed'], required: true },
  amount: { type: Number, required: true },
  description: { type: String },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  status: { type: String, enum: ['completed', 'pending', 'rejected'], default: 'completed' },
  createdAt: { type: Date, default: Date.now }
});

const walletSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  balance: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  totalWithdrawn: { type: Number, default: 0 },
  transactions: [transactionSchema],
  pendingWithdrawal: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now }
});

walletSchema.index({ userId: 1 });

module.exports = mongoose.model('Wallet', walletSchema);
