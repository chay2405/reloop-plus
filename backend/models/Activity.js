import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    type: { 
      type: String, 
      required: true 
    },
    description: { type: String, required: true },
    itemId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Item',
      default: null 
    },
    details: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

export default mongoose.model('Activity', activitySchema);
