import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticateUser } from '../middleware/auth.js';
import Item from '../models/Item.js';
import ResaleListing from '../models/ResaleListing.js';
import Bid from '../models/Bid.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';

const router = Router();

// Browse marketplace: list active listings excluding user's own items
router.get('/marketplace', authenticateUser, async (req, res) => {
  try {
    const listings = await ResaleListing.find({
      sellerId: { $ne: req.user.id },
      status: 'AVAILABLE'
    }).populate('sellerId', 'email');

    const formattedListings = await Promise.all(
      listings.map(async (l) => {
        const bids = await Bid.find({ listingId: l._id }).populate('bidderId', 'email');
        return {
          id: l._id,
          itemId: l.itemId,
          owner_email: l.sellerId?.email || 'unknown@example.com',
          title: l.title,
          description: l.description,
          category: l.category,
          condition: l.condition,
          minimumBid: l.minimumBid,
          highestBid: l.highestBid,
          status: l.status,
          createdAt: l.createdAt,
          bids: bids.map((b) => ({
            id: b._id,
            bidderId: b.bidderId?._id || b.bidderId,
            bidder_email: b.bidderId?.email || 'buyer@example.com',
            amount: b.amount,
            status: b.status,
            createdAt: b.createdAt
          }))
        };
      })
    );

    res.json({ success: true, data: formattedListings });
  } catch (err) {
    console.error('Marketplace GET Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch marketplace listings' });
  }
});

// List an item for resale
router.post('/items', authenticateUser, async (req, res) => {
  const { itemId, title, description, minimumBid, category, condition } = req.body || {};
  if (!description || typeof description !== 'string' || !description.trim() || minimumBid == null) {
    return res.status(400).json({ success: false, message: 'Description and minimum bid are required' });
  }

  const bidVal = Number(minimumBid);
  if (isNaN(bidVal) || bidVal < 0) {
    return res.status(400).json({ success: false, message: 'Minimum bid must be a positive number' });
  }
  if (bidVal > 10000000) {
    return res.status(400).json({ success: false, message: 'Minimum bid is too high (Maximum ₹10,000,000)' });
  }

  if (itemId && !itemId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid itemId format' });
  }

  try {
    let resolvedItemId = itemId;
    let categoryVal = category;
    let conditionVal = condition;

    if (itemId) {
      const existingItem = await Item.findOne({ _id: itemId, ownerId: req.user.id });
      if (!existingItem) {
        return res.status(404).json({ success: false, message: 'Associated item not found or you are not the owner' });
      }
      existingItem.selectedAction = 'RESALE';
      await existingItem.save();
      categoryVal = categoryVal || existingItem.category;
      conditionVal = conditionVal || existingItem.condition;
    } else {
      const newItem = await Item.create({
        ownerId: req.user.id,
        description: description.trim(),
        category: category || 'Other',
        condition: condition || 'Good',
        selectedAction: 'RESALE'
      });
      resolvedItemId = newItem._id;
    }

    const listing = await ResaleListing.create({
      itemId: resolvedItemId,
      sellerId: req.user.id,
      title: (title || 'Resale Item').trim().slice(0, 200),
      description: description.trim(),
      category: categoryVal || 'Other',
      condition: conditionVal || 'Good',
      minimumBid: bidVal,
      highestBid: 0,
      status: 'AVAILABLE'
    });

    await Activity.create({
      userId: req.user.id,
      type: 'RESALE_LISTING',
      description: `Listed item "${listing.title}" for resale starting at ₹${listing.minimumBid}`,
      itemId: resolvedItemId,
      details: {
        listingId: listing._id,
        minimumBid: listing.minimumBid
      }
    });

    res.status(201).json({
      success: true,
      message: 'Item listed successfully',
      data: {
        id: listing._id,
        itemId: listing.itemId,
        title: listing.title,
        description: listing.description,
        minimumBid: listing.minimumBid,
        status: listing.status
      }
    });
  } catch (err) {
    console.error('List Item Error:', err);
    res.status(500).json({ success: false, message: 'Failed to list item for resale' });
  }
});

// Fetch my listed items with bids
router.get('/my-items', authenticateUser, async (req, res) => {
  try {
    const listings = await ResaleListing.find({ sellerId: req.user.id }).populate('sellerId', 'email');
    
    const data = await Promise.all(
      listings.map(async (l) => {
        const bids = await Bid.find({ listingId: l._id }).populate('bidderId', 'email');
        return {
          id: l._id,
          itemId: l.itemId,
          owner_email: l.sellerId?.email || '',
          title: l.title,
          description: l.description,
          category: l.category,
          condition: l.condition,
          minimumBid: l.minimumBid,
          highestBid: l.highestBid,
          status: l.status,
          createdAt: l.createdAt,
          bids: bids.map((b) => ({
            id: b._id,
            bidderId: b.bidderId?._id || b.bidderId,
            bidder_email: b.bidderId?.email || 'buyer@example.com',
            amount: b.amount,
            status: b.status,
            createdAt: b.createdAt
          }))
        };
      })
    );

    res.json({ success: true, data });
  } catch (err) {
    console.error('My Items Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch your items' });
  }
});

// Place bid on listing
router.post('/bid', authenticateUser, async (req, res) => {
  const { itemId, listingId, amount } = req.body || {};
  const bidAmount = Number(amount);

  if (isNaN(bidAmount) || bidAmount <= 0) {
    return res.status(400).json({ success: false, message: 'A valid bid amount is required' });
  }
  if (bidAmount > 10000000) {
    return res.status(400).json({ success: false, message: 'Bid amount is too high (Maximum ₹10,000,000)' });
  }

  if (listingId && !listingId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid listingId format' });
  }
  if (itemId && !itemId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid itemId format' });
  }

  try {
    const query = listingId ? { _id: listingId } : { itemId: itemId };
    const listing = await ResaleListing.findOne({ ...query, status: 'AVAILABLE' }).populate('sellerId', 'email');

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Active resale listing not found' });
    }

    if (String(listing.sellerId._id) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You cannot bid on your own item.' });
    }

    if (bidAmount < listing.minimumBid) {
      return res.status(400).json({ success: false, message: `Bid must be at least the minimum bid of ₹${listing.minimumBid}` });
    }

    if (bidAmount <= listing.highestBid) {
      return res.status(400).json({ success: false, message: `Bid must be higher than the current highest bid of ₹${listing.highestBid}` });
    }

    const bid = await Bid.create({
      listingId: listing._id,
      bidderId: req.user.id,
      amount: bidAmount,
      status: 'ACTIVE'
    });

    listing.highestBid = bidAmount;
    await listing.save();

    await Activity.create({
      userId: req.user.id,
      type: 'BID_PLACED',
      description: `Placed a bid of ₹${bidAmount} on "${listing.title}"`,
      itemId: listing.itemId,
      details: { bidId: bid._id, listingId: listing._id, amount: bidAmount }
    });

    await Notification.create({
      userId: listing.sellerId._id,
      message: `Your item "${listing.title}" received a new bid of ₹${bidAmount}.`
    });

    res.status(201).json({
      success: true,
      message: 'Bid placed successfully',
      data: {
        id: bid._id,
        listingId: bid.listingId,
        amount: bid.amount,
        status: bid.status
      }
    });
  } catch (err) {
    console.error('Place Bid Error:', err);
    res.status(500).json({ success: false, message: 'Failed to place bid' });
  }
});

// Accept bid (seller only)
router.post('/accept-bid', authenticateUser, async (req, res) => {
  const { itemId, listingId, bidId } = req.body || {};

  if (listingId && !listingId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid listingId format' });
  }
  if (itemId && !itemId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid itemId format' });
  }
  if (!bidId || !bidId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid bidId format' });
  }

  try {
    const query = listingId ? { _id: listingId } : { itemId: itemId };
    const listing = await ResaleListing.findOne(query);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    if (String(listing.sellerId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Only the owner can accept bids' });
    }

    if (listing.status !== 'AVAILABLE') {
      return res.status(400).json({ success: false, message: 'Listing is no longer accepting bids' });
    }

    const bid = await Bid.findOne({ _id: bidId, listingId: listing._id });
    if (!bid || bid.status !== 'ACTIVE') {
      return res.status(404).json({ success: false, message: 'Active bid not found' });
    }

    bid.status = 'ACCEPTED';
    await bid.save();

    await Bid.updateMany(
      { listingId: listing._id, _id: { $ne: bid._id } },
      { status: 'REJECTED' }
    );

    listing.status = 'SOLD';
    listing.winningBidId = bid._id;
    await listing.save();

    await Item.updateOne({ _id: listing.itemId }, { selectedAction: 'RESALE' });

    await Transaction.create({
      listingId: listing._id,
      buyerId: bid.bidderId,
      sellerId: req.user.id,
      amount: bid.amount,
      type: 'RESALE',
      status: 'SIMULATED'
    });

    await Activity.create({
      userId: req.user.id,
      type: 'BID_ACCEPTED',
      description: `Sold "${listing.title}" for ₹${bid.amount}`,
      itemId: listing.itemId,
      details: { bidId: bid._id, amount: bid.amount }
    });

    await Activity.create({
      userId: bid.bidderId,
      type: 'RESALE_PURCHASE',
      description: `Won bid for "${listing.title}" at ₹${bid.amount}`,
      itemId: listing.itemId,
      details: { bidId: bid._id, amount: bid.amount }
    });

    await Notification.create({
      userId: bid.bidderId,
      message: `Your bid of ₹${bid.amount} for "${listing.title}" was accepted!`
    });

    res.json({
      success: true,
      message: 'Bid accepted and listing marked as sold',
      data: {
        listing,
        bid
      }
    });
  } catch (err) {
    console.error('Accept Bid Error:', err);
    res.status(500).json({ success: false, message: 'Failed to accept bid' });
  }
});

// Reject bid (seller only)
router.post('/reject-bid', authenticateUser, async (req, res) => {
  const { itemId, listingId, bidId } = req.body || {};

  if (listingId && !listingId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid listingId format' });
  }
  if (itemId && !itemId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid itemId format' });
  }
  if (!bidId || !bidId.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid bidId format' });
  }

  try {
    const query = listingId ? { _id: listingId } : { itemId: itemId };
    const listing = await ResaleListing.findOne(query);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    if (String(listing.sellerId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Only the owner can reject bids' });
    }

    const bid = await Bid.findOne({ _id: bidId, listingId: listing._id });
    if (!bid || bid.status !== 'ACTIVE') {
      return res.status(404).json({ success: false, message: 'Active bid not found' });
    }

    bid.status = 'REJECTED';
    await bid.save();

    res.json({ success: true, message: 'Bid rejected successfully', data: bid });
  } catch (err) {
    console.error('Reject Bid Error:', err);
    res.status(500).json({ success: false, message: 'Failed to reject bid' });
  }
});

// My bids (bids placed by current user)
router.get('/my-bids', authenticateUser, async (req, res) => {
  try {
    const myBids = await Bid.find({ bidderId: req.user.id }).populate({
      path: 'listingId',
      populate: { path: 'sellerId', select: 'email' }
    });

    const bidsWithItemDetails = myBids.map(bid => ({
      id: bid._id,
      itemId: bid.listingId?.itemId,
      amount: bid.amount,
      status: bid.status,
      createdAt: bid.createdAt,
      item_description: bid.listingId?.title || 'Unknown item',
      seller_email: bid.listingId?.sellerId?.email || 'Unknown seller'
    }));

    res.json({ success: true, data: bidsWithItemDetails });
  } catch (err) {
    console.error('My Bids GET Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch your bids' });
  }
});

export default router;
