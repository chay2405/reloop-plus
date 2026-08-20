import mongoose from 'mongoose';

const repairRequestSchema = new mongoose.Schema(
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
    serviceType: { 
      type: String, 
      enum: ['ON_SITE', 'WORKSHOP'], 
      default: 'ON_SITE' 
    },
    location: { type: String, default: null },
    status: { 
      type: String, 
      enum: ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], 
      default: 'PENDING',
      index: true 
    },
    estimatedCost: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model('RepairRequest', repairRequestSchema);
