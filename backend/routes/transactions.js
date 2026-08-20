import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.js';
import Transaction from '../models/Transaction.js';

const router = Router();

// Retrieve simulated transaction records for the logged-in user (buyer or seller)
router.get('/', authenticateUser, async (req, res) => {
  try {
    const list = await Transaction.find({
      $or: [{ buyerId: req.user.id }, { sellerId: req.user.id }]
    })
      .populate('buyerId', 'email')
      .populate('sellerId', 'email')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve transactions' });
  }
});

export default router;
