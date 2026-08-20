import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';

// Route imports
import auth from './routes/auth.js';
import aiDecision from './routes/aiDecision.js';
import resale from './routes/resale.js';
import repair from './routes/repair.js';
import recycle from './routes/recycle.js';
import user from './routes/user.js';
import workers from './routes/workers.js';
import notifications from './routes/notifications.js';
import activity from './routes/activity.js';
import transactions from './routes/transactions.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Connect to MongoDB database
connectDB();

app.use(cors());
app.use(express.json());

// Register API routes
app.use('/api/auth', auth);
app.use('/api/ai', aiDecision);
app.use('/api/resale', resale);
app.use('/api/repair', repair);
app.use('/api/recycle', recycle);
app.use('/api/user', user);
app.use('/api/workers', workers);
app.use('/api/notifications', notifications);
app.use('/api/activity', activity);
app.use('/api/transactions', transactions);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Reloop Plus API is healthy', data: { ok: true } }));

// Centralized error handling
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ success: false, message: 'An internal server error occurred.' });
});

app.listen(PORT, () => {
  console.log(`Reloop Plus backend running on http://localhost:${PORT}`);
});
