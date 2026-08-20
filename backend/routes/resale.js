import { Router } from 'express';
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
  if (!description || minimumBid == null) {
    return res.status(400).json({ success: false, message: 'Description and minimum bid are required' });
  }

  try {
    let resolvedItemId = itemId;
    let categoryVal = category;
    let conditionVal = condition;

    // Check if the item exists, or create a new Item record if not provided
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
        description: description,
        category: category || 'Other',
        condition: condition || 'Good',
        selectedAction: 'RESALE'
      });
      resolvedItemId = newItem._id;
    }

    const listing = await ResaleListing.create({
      itemId: resolvedItemId,
      sellerId: req.user.id,
      title: title || 'Resale Item',
      description: description,
      category: categoryVal || 'Other',
      condition: conditionVal || 'Good',
      minimumBid: Number(minimumBid) || 0,
      highestBid: 0,
      status: 'AVAILABLE'
    });

    // Record activity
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

  if (!bidAmount || bidAmount <= 0) {
    return res.status(400).json({ success: false, message: 'A valid bid amount is required' });
  }

  try {
    // Find active listing by ID or associated itemId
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

    // Create activity for bidder
    await Activity.create({
      userId: req.user.id,
      type: 'BID_PLACED',
      description: `Placed a bid of ₹${bidAmount} on "${listing.title}"`,
      itemId: listing.itemId,
      details: { bidId: bid._id, listingId: listing._id, amount: bidAmount }
    });

    // Create notification for seller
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

    // Accept this bid
    bid.status = 'ACCEPTED';
    await bid.save();

    // Reject all other bids for this listing
    await Bid.updateMany(
      { listingId: listing._id, _id: { $ne: bid._id } },
      { status: 'REJECTED' }
    );

    // Mark listing as SOLD
    listing.status = 'SOLD';
    listing.winningBidId = bid._id;
    await listing.save();

    // Update item selected action
    await Item.updateOne({ _id: listing.itemId }, { selectedAction: 'RESALE' });

    // Record Simulated Transaction
    await Transaction.create({
      listingId: listing._id,
      buyerId: bid.bidderId,
      sellerId: req.user.id,
      amount: bid.amount,
      type: 'RESALE',
      status: 'SIMULATED'
    });

    // Record Activities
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

    // Notification for Buyer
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
