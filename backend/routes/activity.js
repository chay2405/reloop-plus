import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.js';
import Activity from '../models/Activity.js';

const router = Router();

// Get activity logs for authenticated user
router.get('/', authenticateUser, async (req, res) => {
  try {
    const list = await Activity.find({ userId: req.user.id })
      .populate('itemId')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve activity history' });
  }
});

export default router;
