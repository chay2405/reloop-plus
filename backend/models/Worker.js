import mongoose from 'mongoose';

const workerSchema = new mongoose.Schema(
  {
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true, 
      unique: true 
    },
    workerType: { 
      type: String, 
      enum: ['REPAIRER', 'RECYCLER'], 
      required: true 
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    location: { type: String, trim: true },
    verificationStatus: { 
      type: String, 
      enum: ['PENDING', 'VERIFIED'], 
      default: 'VERIFIED' 
    },
    availabilityStatus: { 
      type: String, 
      enum: ['AVAILABLE', 'UNAVAILABLE'], 
      default: 'AVAILABLE' 
    },
    rating: { type: Number, default: 5.0 },
    specialization: { type: String, trim: true },
    acceptedMaterials: { type: String, trim: true },
    estimatedCost: { type: Number, default: 0 },
    estimatedValue: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model('Worker', workerSchema);
