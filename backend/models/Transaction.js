import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    listingId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'ResaleListing',
      default: null 
    },
    requestId: { 
      type: mongoose.Schema.Types.ObjectId,
      default: null 
    },
    buyerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User',
      default: null 
    },
    sellerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User',
      default: null 
    },
    amount: { type: Number, required: true },
    status: { type: String, default: 'SIMULATED' },
    type: { 
      type: String, 
      enum: ['RESALE', 'REPAIR', 'RECYCLE'],
      required: true 
    }
  },
  { timestamps: true }
);

export default mongoose.model('Transaction', transactionSchema);
