const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');
const { getWallet, requestWithdrawal, getAllWithdrawals, processWithdrawal } = require('../controllers/walletController');

// Seller routes
router.get('/wallet/balance', auth, getWallet);
router.post('/wallet/withdraw', auth, requestWithdrawal);

// Admin routes
router.get('/admin/wallet/withdrawals', auth, isAdmin, getAllWithdrawals);
router.post('/admin/wallet/:walletId/process', auth, isAdmin, processWithdrawal);

module.exports = router;
