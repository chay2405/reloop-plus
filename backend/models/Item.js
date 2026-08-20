import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    ownerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    description: { type: String, required: true },
    category: { type: String, default: null },
    condition: { type: String, default: null },
    age: { type: String, default: null },
    imageUrl: { type: String, default: null },
    aiRecommendation: { type: String, default: null },
    aiReason: { type: String, default: null },
    aiConfidence: { type: String, default: null },
    aiModel: { type: String, default: null },
    aiProvider: { type: String, default: 'groq' },
    aiSource: { type: String, default: 'GROQ' },
    selectedAction: { 
      type: String, 
      enum: ['RESALE', 'REPAIR', 'RECYCLE', 'NONE'], 
      default: 'NONE' 
    }
  },
  { timestamps: true }
);

export default mongoose.model('Item', itemSchema);
