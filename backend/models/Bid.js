import mongoose from 'mongoose';

const bidSchema = new mongoose.Schema(
  {
    listingId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'ResaleListing', 
      required: true,
      index: true 
    },
    bidderId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    amount: { type: Number, required: true, min: 0 },
    status: { 
      type: String, 
      enum: ['ACTIVE', 'ACCEPTED', 'REJECTED'], 
      default: 'ACTIVE' 
    }
  },
  { timestamps: true }
);

export default mongoose.model('Bid', bidSchema);
