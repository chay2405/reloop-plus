import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    message: { type: String, required: true },
    read: { 
      type: Boolean, 
      default: false,
      index: true 
    }
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
