import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.js';
import Worker from '../models/Worker.js';

const router = Router();

// Get active available workers (optionally filter by type: REPAIRER or RECYCLER)
router.get('/', authenticateUser, async (req, res) => {
  const { type } = req.query;
  const filter = { availabilityStatus: 'AVAILABLE' };
  if (type) {
    filter.workerType = type;
  }

  try {
    const list = await Worker.find(filter);
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve workers list' });
  }
});

export default router;
