const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Simple register (no email verification) - for MVP
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if(!name) return res.status(400).json({ error:'Name required' });
    let existing = null;
    if(email) existing = await User.findOne({ email });
    if(existing) return res.status(400).json({ error:'Email exists' });
    const hash = password ? await bcrypt.hash(password, 10) : undefined;
    const u = new User({ name, email, phone, passwordHash: hash });
    await u.save();
    const token = jwt.sign({ id: u._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '30d' });
    res.json({ user: u, token });
  } catch(err) {
    console.error(err);
    res.status(500).json({ error:'Server error' });
  }
});

// Simple login by email + password (optional)
router.post('/login', async (req, res)=>{
  try {
    const { email, password } = req.body;
    if(!email || !password) return res.status(400).json({ error:'Provide email+password' });
    const u = await User.findOne({ email });
    if(!u) return res.status(400).json({ error:'User not found' });
    const ok = await bcrypt.compare(password, u.passwordHash || '');
    if(!ok) return res.status(400).json({ error:'Password wrong' });
    const token = jwt.sign({ id: u._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '30d' });
    res.json({ user: u, token });
  } catch(err) {
    console.error(err);
    res.status(500).json({ error:'Server error' });
  }
});

module.exports = router;
