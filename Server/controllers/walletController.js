const Wallet = require('../models/Wallet');
const Notification = require('../models/Notification');
const { getIO } = require('../services/socketService');

const PLATFORM_COMMISSION = 0.05; // 5%

// Credit seller wallet after a sale (called internally from orderController)
exports.creditSeller = async (sellerId, amount, orderId, description) => {
  const commission = Math.round(amount * PLATFORM_COMMISSION);
  const sellerAmount = amount - commission;

  let wallet = await Wallet.findOne({ userId: sellerId });
  if (!wallet) wallet = new Wallet({ userId: sellerId });

  wallet.balance += sellerAmount;
  wallet.totalEarned += sellerAmount;
  wallet.transactions.push({
    type: 'credit',
    amount: sellerAmount,
    description: description || `Sale credited (5% platform fee deducted)`,
    orderId,
    status: 'completed'
  });
  wallet.updatedAt = Date.now();
  await wallet.save();

  // Notify seller
  try {
    await Notification.create({
      userId: sellerId,
      message: `₹${sellerAmount.toLocaleString()} credited to your wallet from laptop sale! (Platform fee: ₹${commission})`,
      type: 'wallet_credited',
      status: 'unread'
    });
    const io = getIO();
    io.to(sellerId.toString()).emit('wallet_update', { balance: wallet.balance });
  } catch (_) {}

  return { sellerAmount, commission };
};

// GET /wallet/balance
exports.getWallet = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    let wallet = await Wallet.findOne({ userId });
    if (!wallet) wallet = { balance: 0, totalEarned: 0, totalWithdrawn: 0, pendingWithdrawal: 0, transactions: [] };
    res.json(wallet);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching wallet', error: err.message });
  }
};

// POST /wallet/withdraw
exports.requestWithdrawal = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { amount, upiId, bankAccount, ifscCode } = req.body;

    if (!amount || amount <= 0) return res.status(400).json({ message: 'Invalid amount' });
    if (!upiId && (!bankAccount || !ifscCode)) return res.status(400).json({ message: 'Provide UPI ID or bank account details' });

    const wallet = await Wallet.findOne({ userId });
    if (!wallet || wallet.balance < amount) return res.status(400).json({ message: 'Insufficient balance' });
    if (wallet.pendingWithdrawal > 0) return res.status(400).json({ message: 'You already have a pending withdrawal request' });

    wallet.balance -= amount;
    wallet.pendingWithdrawal = amount;
    wallet.transactions.push({
      type: 'withdrawal_request',
      amount,
      description: `Withdrawal request via ${upiId ? `UPI: ${upiId}` : `Bank: ${bankAccount}`}`,
      status: 'pending'
    });
    wallet.updatedAt = Date.now();
    await wallet.save();

    res.json({ message: 'Withdrawal request submitted. Admin will process within 24-48 hours.', balance: wallet.balance });
  } catch (err) {
    res.status(500).json({ message: 'Error requesting withdrawal', error: err.message });
  }
};

// GET /admin/wallet/withdrawals (admin only)
exports.getAllWithdrawals = async (req, res) => {
  try {
    const wallets = await Wallet.find({ pendingWithdrawal: { $gt: 0 } }).populate('userId', 'name email phone upiId bankAccount ifscCode');
    const requests = wallets.map(w => {
      const pending = w.transactions.filter(t => t.type === 'withdrawal_request' && t.status === 'pending');
      return { walletId: w._id, user: w.userId, pendingAmount: w.pendingWithdrawal, requests: pending };
    });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching withdrawals', error: err.message });
  }
};

// POST /admin/wallet/:walletId/process (admin only)
exports.processWithdrawal = async (req, res) => {
  try {
    const { walletId } = req.params;
    const { action, note } = req.body; // action: 'approve' | 'reject'

    const wallet = await Wallet.findById(walletId);
    if (!wallet) return res.status(404).json({ message: 'Wallet not found' });
    if (wallet.pendingWithdrawal === 0) return res.status(400).json({ message: 'No pending withdrawal' });

    const amount = wallet.pendingWithdrawal;
    const pendingTx = wallet.transactions.find(t => t.type === 'withdrawal_request' && t.status === 'pending');

    if (action === 'approve') {
      wallet.totalWithdrawn += amount;
      wallet.pendingWithdrawal = 0;
      if (pendingTx) pendingTx.status = 'completed';
      wallet.transactions.push({ type: 'withdrawal_processed', amount, description: note || 'Withdrawal approved by admin', status: 'completed' });

      await Notification.create({
        userId: wallet.userId,
        message: `Your withdrawal of ₹${amount.toLocaleString()} has been approved and processed!`,
        type: 'withdrawal_processed',
        status: 'unread'
      });
    } else {
      // Reject — refund balance
      wallet.balance += amount;
      wallet.pendingWithdrawal = 0;
      if (pendingTx) pendingTx.status = 'rejected';
      wallet.transactions.push({ type: 'withdrawal_processed', amount, description: note || 'Withdrawal rejected by admin', status: 'rejected' });

      await Notification.create({
        userId: wallet.userId,
        message: `Your withdrawal of ₹${amount.toLocaleString()} was rejected. Amount refunded to wallet. Reason: ${note || 'No reason provided'}`,
        type: 'withdrawal_processed',
        status: 'unread'
      });
    }

    wallet.updatedAt = Date.now();
    await wallet.save();

    res.json({ message: `Withdrawal ${action === 'approve' ? 'approved' : 'rejected'} successfully` });
  } catch (err) {
    res.status(500).json({ message: 'Error processing withdrawal', error: err.message });
  }
};
