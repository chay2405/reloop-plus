import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Worker from '../models/Worker.js';

dotenv.config();

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'reloop_plus_secret_key_12345';

router.post('/register', async (req, res) => {
  const { email, password, role, name, phone, address, workerType } = req.body || {};
  if (!email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Email, password, and role are required' });
  }
  if (!['USER', 'WORKER'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Role must be USER or WORKER' });
  }

  const normalized = String(email).trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalized)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
  }

  try {
    const existing = await User.findOne({ email: normalized });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      email: normalized,
      passwordHash,
      role,
      name: name || '',
      phone: phone || '',
      address: address || ''
    });

    // If role is WORKER, also create the Worker profile
    if (role === 'WORKER') {
      await Worker.create({
        userId: user._id,
        workerType: workerType || 'REPAIRER',
        name: name || normalized.split('@')[0],
        phone: phone || '',
        address: address || '',
        location: req.body.location || 'Within 5 miles',
        availabilityStatus: 'AVAILABLE',
        verificationStatus: 'VERIFIED'
      });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        id: user._id,
        email: user.email,
        role: user.role,
        token
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Registration failed due to server error' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const normalized = String(email).trim().toLowerCase();

  try {
    const user = await User.findOne({ email: normalized });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const matches = await bcrypt.compare(String(password), user.passwordHash);
    if (!matches) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: user._id,
        email: user.email,
        role: user.role,
        token
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Login failed due to server error' });
  }
});

export default router;
