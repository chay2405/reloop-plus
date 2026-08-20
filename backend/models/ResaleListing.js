import mongoose from 'mongoose';

const resaleListingSchema = new mongoose.Schema(
  {
    itemId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Item', 
      required: true 
    },
    sellerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, default: null },
    condition: { type: String, default: null },
    minimumBid: { type: Number, required: true, min: 0 },
    highestBid: { type: Number, default: 0 },
    winningBidId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid', default: null },
    status: { 
      type: String, 
      enum: ['AVAILABLE', 'SOLD', 'CANCELLED'], 
      default: 'AVAILABLE',
      index: true 
    }
  },
  { timestamps: true }
);

export default mongoose.model('ResaleListing', resaleListingSchema);
