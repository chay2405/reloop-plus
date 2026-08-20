import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.js';
import Item from '../models/Item.js';
import Worker from '../models/Worker.js';
import RecycleRequest from '../models/RecycleRequest.js';
import Transaction from '../models/Transaction.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';

const router = Router();

// Fetch recycling requests (authenticated)
router.get('/requests', authenticateUser, async (req, res) => {
  const { userId, workerId, status } = req.query;
  const filter = {};

  if (userId) filter.userId = userId;
  if (workerId) {
    const w = await Worker.findOne({
      $or: [
        { userId: mongoose.Types.ObjectId.isValid(workerId) ? workerId : null },
        { _id: mongoose.Types.ObjectId.isValid(workerId) ? workerId : null }
      ]
    });
    if (w) filter.workerId = w._id;
    else filter.workerId = workerId;
  }
  if (status) filter.status = status;

  try {
    const list = await RecycleRequest.find(filter)
      .populate('userId', 'email')
      .populate({
        path: 'workerId',
        populate: { path: 'userId', select: 'email' }
      })
      .sort({ createdAt: -1 });

    const formatted = list.map((r) => ({
      id: r._id,
      userId: r.userId?._id || r.userId,
      userEmail: r.userId?.email || '',
      workerId: r.workerId?._id || r.workerId,
      workerEmail: r.workerId?.userId?.email || '',
      workerName: r.workerId?.name || '',
      description: r.description,
      materialType: r.materialType,
      location: r.location,
      status: r.status,
      estimatedValue: r.estimatedValue,
      userChoice: r.userChoice,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Fetch Recycle Requests Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch recycle requests' });
  }
});

// Fetch available recycling requests for recyclers
router.get('/requests/available', authenticateUser, async (req, res) => {
  try {
    const list = await RecycleRequest.find({ status: 'PENDING' })
      .populate('userId', 'email')
      .sort({ createdAt: -1 });

    const formatted = list.map((r) => ({
      id: r._id,
      userId: r.userId?._id || r.userId,
      userEmail: r.userId?.email || '',
      description: r.description,
      materialType: r.materialType,
      location: r.location,
      status: r.status,
      estimatedValue: r.estimatedValue,
      userChoice: r.userChoice,
      createdAt: r.createdAt
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Fetch Available Recycle Requests Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch available recycle requests' });
  }
});

// Create recycle request (User only)
router.post('/requests', authenticateUser, async (req, res) => {
  const { itemId, description, workerId, choice, location, materialType } = req.body || {};
  if (!description) {
    return res.status(400).json({ success: false, message: 'Description is required' });
  }

  try {
    let resolvedItemId = itemId;
    let finalDescription = description;
    let finalMaterialType = materialType || 'Other';

    if (itemId) {
      const item = await Item.findOne({ _id: itemId, ownerId: req.user.id });
      if (!item) {
        return res.status(404).json({ success: false, message: 'Item not found or unauthorized' });
      }
      item.selectedAction = 'RECYCLE';
      await item.save();
      finalDescription = finalDescription || item.description;
      finalMaterialType = finalMaterialType || item.category || 'Other';
    } else {
      const newItem = await Item.create({
        ownerId: req.user.id,
        description: description,
        selectedAction: 'RECYCLE'
      });
      resolvedItemId = newItem._id;
    }

    let estimatedValue = 0;
    if (choice === 'VALUE') {
      if (workerId) {
        const worker = await Worker.findById(workerId);
        if (worker) estimatedValue = worker.estimatedValue || Math.round(50 + Math.random() * 450); // in INR
      } else {
        estimatedValue = Math.round(50 + Math.random() * 450);
      }
    }

    const request = await RecycleRequest.create({
      userId: req.user.id,
      workerId: workerId || null,
      itemId: resolvedItemId,
      description: finalDescription,
      materialType: finalMaterialType,
      location: location || '',
      estimatedValue,
      userChoice: choice === 'VALUE' ? 'RECEIVE_ESTIMATED_VALUE' : 'RECYCLE_RESPONSIBLY',
      status: 'PENDING'
    });

    // Record activity
    await Activity.create({
      userId: req.user.id,
      type: 'RECYCLE_REQUEST',
      description: `Submitted recycling request for "${request.description}" (${request.userChoice.replace('_', ' ').toLowerCase()})`,
      itemId: resolvedItemId,
      details: { requestId: request._id }
    });

    if (workerId) {
      const targetWorker = await Worker.findById(workerId);
      if (targetWorker) {
        await Notification.create({
          userId: targetWorker.userId,
          message: `New pending recycling collection request: "${request.description}".`
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Recycle request created successfully',
      data: {
        id: request._id,
        itemId: request.itemId,
        description: request.description,
        status: request.status,
        estimatedValue: request.estimatedValue,
        userChoice: request.userChoice,
        createdAt: request.createdAt
      }
    });
  } catch (err) {
    console.error('Create Recycle Request Error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit recycle request' });
  }
});

// Worker accepts recycle request (Worker only)
router.post('/requests/:id/accept', authenticateUser, async (req, res) => {
  const requestId = req.params.id;

  try {
    const worker = await Worker.findOne({ userId: req.user.id });
    if (!worker || worker.workerType !== 'RECYCLER') {
      return res.status(403).json({ success: false, message: 'Only recyclers can accept recycling jobs' });
    }

    const request = await RecycleRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycle request not found' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    request.workerId = worker._id;
    request.status = 'ACCEPTED';
    request.updatedAt = new Date();
    await request.save();

    // User Notification
    await Notification.create({
      userId: request.userId,
      message: `Your recycling request for "${request.description}" was accepted by recycler ${worker.name}.`
    });

    // Activities
    await Activity.create({
      userId: request.userId,
      type: 'RECYCLE_ACCEPTED',
      description: `Recycle request for "${request.description}" accepted by ${worker.name}`,
      itemId: request.itemId,
      details: { requestId: request._id }
    });

    await Activity.create({
      userId: req.user.id,
      type: 'WORKER_RECYCLE_ACCEPTED',
      description: `Accepted recycling job: "${request.description}"`,
      itemId: request.itemId,
      details: { requestId: request._id }
    });

    res.json({
      success: true,
      message: 'Recycle request accepted successfully',
      data: {
        id: request._id,
        status: request.status,
        workerName: worker.name
      }
    });
  } catch (err) {
    console.error('Accept Recycle Request Error:', err);
    res.status(500).json({ success: false, message: 'Failed to accept recycle request' });
  }
});

// Update recycle request status timeline (Worker only)
router.patch('/requests/:id/status', authenticateUser, async (req, res) => {
  const requestId = req.params.id;
  const { status } = req.body || {};
  const allowed = ['ACCEPTED', 'COLLECTED', 'PROCESSING', 'COMPLETED', 'CANCELLED'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid recycling status update' });
  }

  try {
    const worker = await Worker.findOne({ userId: req.user.id });
    if (!worker || worker.workerType !== 'RECYCLER') {
      return res.status(403).json({ success: false, message: 'Only recyclers can update recycling statuses' });
    }

    const request = await RecycleRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycle request not found' });
    }

    if (String(request.workerId) !== String(worker._id)) {
      return res.status(403).json({ success: false, message: 'You are not the assigned recycler for this request' });
    }

    request.status = status;
    request.updatedAt = new Date();
    await request.save();

    let displayStatus = status.toLowerCase();
    await Notification.create({
      userId: request.userId,
      message: `Your recycling request for "${request.description}" is now ${displayStatus}.`
    });

    await Activity.create({
      userId: request.userId,
      type: `RECYCLE_${status}`,
      description: `Recycling request for "${request.description}" updated to: ${displayStatus}`,
      itemId: request.itemId,
      details: { requestId: request._id, status }
    });

    // If completed and choice is VALUE, trigger simulated payment (Worker pays user)
    if (status === 'COMPLETED' && request.userChoice === 'RECEIVE_ESTIMATED_VALUE' && request.estimatedValue > 0) {
      await Transaction.create({
        requestId: request._id,
        buyerId: request.userId, // user receives money
        sellerId: req.user.id, // worker pays money
        amount: request.estimatedValue,
        type: 'RECYCLE',
        status: 'SIMULATED'
      });
    }

    res.json({
      success: true,
      message: `Recycling status updated to ${status}`,
      data: {
        id: request._id,
        status: request.status
      }
    });
  } catch (err) {
    console.error('Update Recycle Request Error:', err);
    res.status(500).json({ success: false, message: 'Failed to update recycling status' });
  }
});

export default router;
