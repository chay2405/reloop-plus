import { Router } from 'express';
import { authenticateUser } from '../middleware/auth.js';
import Item from '../models/Item.js';
import Worker from '../models/Worker.js';
import RepairRequest from '../models/RepairRequest.js';
import Transaction from '../models/Transaction.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';

const router = Router();

// Fetch repair requests (authenticated)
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
    const list = await RepairRequest.find(filter)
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
      serviceType: r.serviceType,
      location: r.location,
      status: r.status,
      estimatedCost: r.estimatedCost,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Fetch Repair Requests Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch repair requests' });
  }
});

// Fetch pending requests available for workers
router.get('/requests/available', authenticateUser, async (req, res) => {
  try {
    const list = await RepairRequest.find({ status: 'PENDING' })
      .populate('userId', 'email')
      .sort({ createdAt: -1 });

    const formatted = list.map((r) => ({
      id: r._id,
      userId: r.userId?._id || r.userId,
      userEmail: r.userId?.email || '',
      description: r.description,
      serviceType: r.serviceType,
      location: r.location,
      status: r.status,
      estimatedCost: r.estimatedCost,
      createdAt: r.createdAt
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Fetch Available Repair Requests Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch available repair requests' });
  }
});

// Create repair request (User only)
router.post('/requests', authenticateUser, async (req, res) => {
  const { itemId, description, workerId, serviceType, location } = req.body || {};
  if (!description) {
    return res.status(400).json({ success: false, message: 'Description is required' });
  }

  try {
    let resolvedItemId = itemId;
    let finalDescription = description;

    if (itemId) {
      const item = await Item.findOne({ _id: itemId, ownerId: req.user.id });
      if (!item) {
        return res.status(404).json({ success: false, message: 'Item not found or unauthorized' });
      }
      item.selectedAction = 'REPAIR';
      await item.save();
      finalDescription = finalDescription || item.description;
    } else {
      const newItem = await Item.create({
        ownerId: req.user.id,
        description: description,
        selectedAction: 'REPAIR'
      });
      resolvedItemId = newItem._id;
    }

    let estimatedCost = 0;
    if (workerId) {
      const worker = await Worker.findById(workerId);
      if (worker) estimatedCost = worker.estimatedCost || 500; // default estimated cost in INR
    }

    const request = await RepairRequest.create({
      userId: req.user.id,
      workerId: workerId || null,
      itemId: resolvedItemId,
      description: finalDescription,
      serviceType: serviceType || 'ON_SITE',
      location: location || '',
      status: 'PENDING',
      estimatedCost
    });

    // Save activity
    await Activity.create({
      userId: req.user.id,
      type: 'REPAIR_REQUEST',
      description: `Submitted a repair request for "${request.description}"`,
      itemId: resolvedItemId,
      details: { requestId: request._id }
    });

    // If pre-selected worker, notify them
    if (workerId) {
      const targetWorker = await Worker.findById(workerId);
      if (targetWorker) {
        await Notification.create({
          userId: targetWorker.userId,
          message: `New pending repair request received: "${request.description}".`
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Repair request created successfully',
      data: {
        id: request._id,
        itemId: request.itemId,
        description: request.description,
        status: request.status,
        estimatedCost: request.estimatedCost,
        createdAt: request.createdAt
      }
    });
  } catch (err) {
    console.error('Create Repair Request Error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit repair request' });
  }
});

// Worker accepts repair request (Worker only)
router.post('/requests/:id/accept', authenticateUser, async (req, res) => {
  const requestId = req.params.id;

  try {
    const worker = await Worker.findOne({ userId: req.user.id });
    if (!worker || worker.workerType !== 'REPAIRER') {
      return res.status(403).json({ success: false, message: 'Only specialized repair workers can accept repair requests' });
    }

    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Repair request not found' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    request.workerId = worker._id;
    request.status = 'ACCEPTED';
    request.updatedAt = new Date();
    await request.save();

    // Create user notification
    await Notification.create({
      userId: request.userId,
      message: `Your repair request for "${request.description}" was accepted by ${worker.name}.`
    });

    // Create activities
    await Activity.create({
      userId: request.userId,
      type: 'REPAIR_ACCEPTED',
      description: `Repair request for "${request.description}" accepted by ${worker.name}`,
      itemId: request.itemId,
      details: { requestId: request._id, workerId: worker._id }
    });

    await Activity.create({
      userId: req.user.id, // worker user id
      type: 'WORKER_JOB_ACCEPTED',
      description: `Accepted repair job: "${request.description}"`,
      itemId: request.itemId,
      details: { requestId: request._id }
    });

    res.json({
      success: true,
      message: 'Repair request accepted successfully',
      data: {
        id: request._id,
        status: request.status,
        workerName: worker.name
      }
    });
  } catch (err) {
    console.error('Accept Repair Request Error:', err);
    res.status(500).json({ success: false, message: 'Failed to accept repair request' });
  }
});

// Update repair request status (Worker only)
router.patch('/requests/:id/status', authenticateUser, async (req, res) => {
  const requestId = req.params.id;
  const { status } = req.body || {};
  const allowed = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status update' });
  }

  try {
    const worker = await Worker.findOne({ userId: req.user.id });
    if (!worker || worker.workerType !== 'REPAIRER') {
      return res.status(403).json({ success: false, message: 'Only repair workers can update repair statuses' });
    }

    const request = await RepairRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Repair request not found' });
    }

    if (String(request.workerId) !== String(worker._id)) {
      return res.status(403).json({ success: false, message: 'You are not the assigned worker for this request' });
    }

    if (request.status === 'PENDING' && status !== 'ACCEPTED') {
      return res.status(400).json({ success: false, message: 'Must accept request first' });
    }

    request.status = status;
    request.updatedAt = new Date();
    await request.save();

    // Notify User
    let displayStatus = status.replace('_', ' ').toLowerCase();
    await Notification.create({
      userId: request.userId,
      message: `Your repair request for "${request.description}" is now ${displayStatus}.`
    });

    // Create activity log
    await Activity.create({
      userId: request.userId,
      type: `REPAIR_${status}`,
      description: `Repair request for "${request.description}" is now ${displayStatus}`,
      itemId: request.itemId,
      details: { requestId: request._id, status }
    });

    // Handle completed transaction log
    if (status === 'COMPLETED') {
      await Transaction.create({
        requestId: request._id,
        buyerId: request.userId,
        sellerId: req.user.id, // worker userId
        amount: request.estimatedCost || 0,
        type: 'REPAIR',
        status: 'SIMULATED'
      });
    }

    res.json({
      success: true,
      message: `Repair request status updated to ${status}`,
      data: {
        id: request._id,
        status: request.status
      }
    });
  } catch (err) {
    console.error('Update Repair Request Error:', err);
    res.status(500).json({ success: false, message: 'Failed to update repair status' });
  }
});

export default router;
