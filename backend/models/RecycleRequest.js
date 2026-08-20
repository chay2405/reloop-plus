import mongoose from 'mongoose';

const recycleRequestSchema = new mongoose.Schema(
  {
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    workerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Worker', 
      default: null,
      index: true 
    },
    itemId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Item',
      default: null
    },
    description: { type: String, required: true },
    materialType: { type: String, default: null },
    location: { type: String, default: null },
    estimatedValue: { type: Number, default: 0 },
    userChoice: { 
      type: String, 
      enum: ['RECYCLE_RESPONSIBLY', 'RECEIVE_ESTIMATED_VALUE'], 
      default: 'RECYCLE_RESPONSIBLY' 
    },
    status: { 
      type: String, 
      enum: ['PENDING', 'ACCEPTED', 'COLLECTED', 'PROCESSING', 'COMPLETED', 'CANCELLED'], 
      default: 'PENDING',
      index: true 
    }
  },
  { timestamps: true }
);

export default mongoose.model('RecycleRequest', recycleRequestSchema);
