import { Router } from 'express';
import mongoose from 'mongoose';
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

  if (userId) {
    if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid userId format' });
    }
    filter.userId = userId;
  }
  
  if (workerId) {
    if (!workerId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid workerId format' });
    }
    try {
      const w = await Worker.findOne({
        $or: [
          { userId: workerId },
          { _id: workerId }
        ]
      });
      if (w) filter.workerId = w._id;
      else filter.workerId = workerId;
    } catch (e) {
      return res.status(400).json({ success: false, message: 'Error querying worker profile' });
    }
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

// Fetch pending requests available for workers (Worker only)
router.get('/requests/available', authenticateUser, async (req, res) => {
  try {
    // Authorization check: Only workers with role WORKER and workerType REPAIRER can view this queue
    const worker = await Worker.findOne({ userId: req.user.id });
    if (!worker || worker.workerType !== 'REPAIRER') {
      return res.status(403).json({ success: false, message: 'Access denied: Only repair workers can view available requests' });
    }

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
  if (!description || typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({ success: false, message: 'Description is required' });
  }

  if (itemId && !itemId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid itemId format' });
  }

  if (workerId && !workerId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid workerId format' });
  }

  try {
    let resolvedItemId = itemId;
    let finalDescription = description.trim();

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
        description: finalDescription,
        selectedAction: 'REPAIR'
      });
      resolvedItemId = newItem._id;
    }

    let estimatedCost = 0;
    if (workerId) {
      const worker = await Worker.findById(workerId);
      if (worker) estimatedCost = worker.estimatedCost || 500;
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

    await Activity.create({
      userId: req.user.id,
      type: 'REPAIR_REQUEST',
      description: `Submitted a repair request for "${request.description}"`,
      itemId: resolvedItemId,
      details: { requestId: request._id }
    });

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
  if (!requestId || !requestId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid request ID format' });
  }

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
    request.estimatedCost = worker.estimatedCost || 500;
    request.updatedAt = new Date();
    await request.save();

    await Notification.create({
      userId: request.userId,
      message: `Your repair request for "${request.description}" was accepted by ${worker.name}.`
    });

    await Activity.create({
      userId: request.userId,
      type: 'REPAIR_ACCEPTED',
      description: `Repair request for "${request.description}" accepted by ${worker.name}`,
      itemId: request.itemId,
      details: { requestId: request._id, workerId: worker._id }
    });

    await Activity.create({
      userId: req.user.id,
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

  if (!requestId || !requestId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid request ID format' });
  }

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

    // State Machine Guards
    if (['COMPLETED', 'CANCELLED'].includes(request.status)) {
      return res.status(400).json({ success: false, message: `Cannot modify a job that is already ${request.status.toLowerCase()}` });
    }

    const statusWorkflow = {
      'ACCEPTED': ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      'IN_PROGRESS': ['COMPLETED', 'CANCELLED']
    };
    const allowedNext = statusWorkflow[request.status];
    if (allowedNext && !allowedNext.includes(status)) {
      return res.status(400).json({ success: false, message: `Cannot transition status from ${request.status} to ${status}` });
    }

    request.status = status;
    request.updatedAt = new Date();
    await request.save();

    let displayStatus = status.replace('_', ' ').toLowerCase();
    await Notification.create({
      userId: request.userId,
      message: `Your repair request for "${request.description}" is now ${displayStatus}.`
    });

    await Activity.create({
      userId: request.userId,
      type: `REPAIR_${status}`,
      description: `Repair request for "${request.description}" is now ${displayStatus}`,
      itemId: request.itemId,
      details: { requestId: request._id, status }
    });

    if (status === 'COMPLETED') {
      await Transaction.create({
        requestId: request._id,
        buyerId: request.userId,
        sellerId: req.user.id,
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
