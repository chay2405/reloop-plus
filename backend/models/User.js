import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      lowercase: true, 
      trim: true,
      index: true 
    },
    passwordHash: { type: String, required: true },
    role: { 
      type: String, 
      enum: ['USER', 'WORKER'], 
      default: 'USER' 
    },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
