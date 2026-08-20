import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.js';
import ResaleListing from '../models/ResaleListing.js';
import RepairRequest from '../models/RepairRequest.js';
import RecycleRequest from '../models/RecycleRequest.js';
import Bid from '../models/Bid.js';

const router = Router();

// Aggregate history from resale (SOLD), repair, and recycle
router.get('/history', authenticateUser, async (req, res) => {
  const uid = req.user.id;

  try {
    const history = [];

    // 1. Resale: sold listings owned by user
    const listings = await ResaleListing.find({ sellerId: uid, status: 'SOLD' }).populate('itemId');
    for (const l of listings) {
      let buyerEmail = '';
      if (l.winningBidId) {
        const winningBid = await Bid.findById(l.winningBidId).populate('bidderId', 'email');
        buyerEmail = winningBid?.bidderId?.email || 'buyer@example.com';
      }

      history.push({
        id: `resale-${l._id}`,
        type: 'RESALE',
        description: l.title || l.description,
        category: l.category,
        condition: l.condition,
        status: l.status,
        final_price: l.highestBid,
        buyer_email: buyerEmail,
        created_at: l.createdAt
      });
    }

    // 2. Repair requests by user
    const repairs = await RepairRequest.find({ userId: uid }).populate('workerId');
    for (const r of repairs) {
      history.push({
        id: `repair-${r._id}`,
        type: 'REPAIR',
        description: r.description,
        category: null,
        condition: null,
        status: r.status,
        worker_notes: r.status === 'COMPLETED' ? 'Completed successfully' : null,
        estimated_completion: r.updatedAt,
        created_at: r.createdAt
      });
    }

    // 3. Recycle requests by user
    const recycles = await RecycleRequest.find({ userId: uid }).populate('workerId');
    for (const r of recycles) {
      history.push({
        id: `recycle-${r._id}`,
        type: 'RECYCLE',
        description: r.description,
        category: r.materialType || null,
        condition: null,
        status: r.status,
        recycling_center: r.workerId ? r.workerId.name : null,
        environmental_impact: r.status === 'COMPLETED' ? 'Materials recovered responsibly' : null,
        created_at: r.createdAt
      });
    }

    // Sort newest first
    history.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json({ success: true, data: history });
  } catch (err) {
    console.error('History Route Error:', err);
    res.status(500).json({ success: false, message: 'Failed to aggregate past history' });
  }
});

export default router;
