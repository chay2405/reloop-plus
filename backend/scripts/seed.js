import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import Item from '../models/Item.js';
import ResaleListing from '../models/ResaleListing.js';
import Bid from '../models/Bid.js';
import RepairRequest from '../models/RepairRequest.js';
import RecycleRequest from '../models/RecycleRequest.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import Transaction from '../models/Transaction.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/reloop_plus';

async function seed() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('Database connected. Wiping existing collection data...');

    await User.deleteMany({});
    await Worker.deleteMany({});
    await Item.deleteMany({});
    await ResaleListing.deleteMany({});
    await Bid.deleteMany({});
    await RepairRequest.deleteMany({});
    await RecycleRequest.deleteMany({});
    await Activity.deleteMany({});
    await Notification.deleteMany({});
    await Transaction.deleteMany({});

    console.log('Collections cleared. Seeding users...');

    const passHash = await bcrypt.hash('password123', 10);

    // 1. Create Users
    const userA = await User.create({
      name: 'Chaitanya UserA',
      email: 'usera@example.com',
      passwordHash: passHash,
      role: 'USER',
      phone: '9876543210',
      address: '123 Leafy Lane, Green City'
    });

    const userB = await User.create({
      name: 'Relooper UserB',
      email: 'userb@example.com',
      passwordHash: passHash,
      role: 'USER',
      phone: '8765432109',
      address: '456 Earthy Blvd, Eco Town'
    });

    const repairWorkerUser = await User.create({
      name: 'Alex Fixer',
      email: 'repairer@example.com',
      passwordHash: passHash,
      role: 'WORKER',
      phone: '7654321098',
      address: '789 Tool Road, workshop city'
    });

    const recycleWorkerUser = await User.create({
      name: 'Samantha Eco',
      email: 'recycler@example.com',
      passwordHash: passHash,
      role: 'WORKER',
      phone: '6543210987',
      address: '101 Bin Avenue, Scrap Depot'
    });

    console.log('Users seeded. Seeding worker profiles...');

    // 2. Create Workers
    const repairWorker = await Worker.create({
      userId: repairWorkerUser._id,
      workerType: 'REPAIRER',
      name: 'Alex Fixer',
      phone: '7654321098',
      address: '789 Tool Road, workshop city',
      location: 'Within 3 miles',
      verificationStatus: 'VERIFIED',
      availabilityStatus: 'AVAILABLE',
      rating: 4.8,
      specialization: 'Electronics & Appliances',
      estimatedCost: 650
    });

    const recycleWorker = await Worker.create({
      userId: recycleWorkerUser._id,
      workerType: 'RECYCLER',
      name: 'Samantha Eco',
      phone: '6543210987',
      address: '101 Bin Avenue, Scrap Depot',
      location: 'Within 5 miles',
      verificationStatus: 'VERIFIED',
      availabilityStatus: 'AVAILABLE',
      rating: 4.9,
      acceptedMaterials: 'E-Waste, Plastics, Metals',
      estimatedValue: 120
    });

    console.log('Worker profiles seeded. Seeding items and marketplace listings...');

    // 3. Create items and listings
    const chairItem = await Item.create({
      ownerId: userB._id,
      description: 'Vintage wooden chair, minor scratches, stable',
      category: 'Furniture',
      condition: 'Good',
      age: '5 years',
      aiRecommendation: 'RESALE',
      aiReason: 'Item is fully functional and stable with minor wear; resale is recommended to recover value.',
      aiConfidence: 'HIGH',
      selectedAction: 'RESALE'
    });

    const chairListing = await ResaleListing.create({
      itemId: chairItem._id,
      sellerId: userB._id,
      title: 'Vintage Wooden Chair',
      description: 'Sturdy wooden chair, classic style. Perfect for dining or study.',
      category: 'Furniture',
      condition: 'Good',
      minimumBid: 2500,
      highestBid: 0,
      status: 'AVAILABLE'
    });

    const phoneItem = await Item.create({
      ownerId: userB._id,
      description: 'Samsung washing machine, stops spinning mid-cycle',
      category: 'Appliances',
      condition: 'Fair',
      age: '3 years',
      aiRecommendation: 'REPAIR',
      aiReason: 'Washing machine powers on but stops mid-cycle, suggesting a repairable pump or motor issue.',
      aiConfidence: 'MEDIUM',
      selectedAction: 'REPAIR'
    });

    const phoneListing = await ResaleListing.create({
      itemId: phoneItem._id,
      sellerId: userB._id,
      title: 'Samsung Washing Machine (Needs repair)',
      description: 'Powers on but stops spinning mid-cycle. Good for someone who can repair it.',
      category: 'Appliances',
      condition: 'Fair',
      minimumBid: 5000,
      highestBid: 5500,
      status: 'AVAILABLE'
    });

    // Place a bid on the washing machine
    const bidOnPhone = await Bid.create({
      listingId: phoneListing._id,
      bidderId: userA._id,
      amount: 5500,
      status: 'ACTIVE'
    });
    phoneListing.highestBid = 5500;
    await phoneListing.save();

    console.log('Marketplace listings and bids seeded. Seeding service requests...');

    // 4. Create Repair Request
    const laptopRepairItem = await Item.create({
      ownerId: userA._id,
      description: 'Asus Laptop, cracked display screen',
      category: 'Electronics',
      condition: 'Broken',
      age: '2 years',
      aiRecommendation: 'REPAIR',
      aiReason: 'A cracked laptop screen can be replaced. Screen repair preserves the high value of the laptop.',
      aiConfidence: 'HIGH',
      selectedAction: 'REPAIR'
    });

    const repairRequest = await RepairRequest.create({
      userId: userA._id,
      workerId: repairWorker._id,
      itemId: laptopRepairItem._id,
      description: 'Replace Asus laptop display panel due to severe cracks.',
      serviceType: 'WORKSHOP',
      location: '123 Leafy Lane, Green City',
      status: 'ACCEPTED',
      estimatedCost: 3500
    });

    // 5. Create Recycle Request
    const printerRecycleItem = await Item.create({
      ownerId: userA._id,
      description: 'Old obsolete inkjet printer, not turning on at all',
      category: 'Electronics',
      condition: 'Broken',
      age: '8 years',
      aiRecommendation: 'RECYCLE',
      aiReason: 'An obsolete, broken printer has low resale and repair feasibility. E-waste recycling recovers metals.',
      aiConfidence: 'HIGH',
      selectedAction: 'RECYCLE'
    });

    const recycleRequest = await RecycleRequest.create({
      userId: userA._id,
      workerId: recycleWorker._id,
      itemId: printerRecycleItem._id,
      description: 'Old broken printer recycling.',
      materialType: 'E-Waste',
      location: '123 Leafy Lane, Green City',
      estimatedValue: 150,
      userChoice: 'RECEIVE_ESTIMATED_VALUE',
      status: 'ACCEPTED'
    });

    console.log('Service requests seeded. Seeding logging activities and notifications...');

    // 6. Seed Activities
    await Activity.create({
      userId: userB._id,
      type: 'RESALE_LISTING',
      description: 'Listed item "Vintage Wooden Chair" for resale starting at ₹2500',
      itemId: chairItem._id
    });

    await Activity.create({
      userId: userA._id,
      type: 'BID_PLACED',
      description: 'Placed a bid of ₹5500 on "Samsung Washing Machine (Needs repair)"',
      itemId: phoneItem._id
    });

    await Activity.create({
      userId: userA._id,
      type: 'REPAIR_REQUEST',
      description: 'Submitted a repair request for laptop screen replacement',
      itemId: laptopRepairItem._id
    });

    // 7. Seed Notifications
    await Notification.create({
      userId: userB._id,
      message: 'Your item "Samsung Washing Machine" received a new bid of ₹5500.'
    });

    await Notification.create({
      userId: userA._id,
      message: `Your repair request for "Asus Laptop" was accepted by ${repairWorker.name}.`
    });

    console.log('Seeding process completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding process failed with error:', err.message);
    process.exit(1);
  }
}

seed();
