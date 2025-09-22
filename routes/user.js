const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Save/update profile (dob/tob/place)
router.post('/profile', async (req, res) => {
  try {
    const { userId, name, dob, tob, place } = req.body;
    if(!userId) return res.status(400).json({ error:'userId required' });
    const u = await User.findById(userId);
    if(!u) return res.status(404).json({ error:'user not found' });
    u.name = name || u.name;
    u.dob = dob || u.dob;
    u.tob = tob || u.tob;
    u.place = place || u.place;
    await u.save();
    res.json({ user: u });
  } catch(err) {
    console.error(err); res.status(500).json({ error:'Server error' });
  }
});

// Get user by id
router.get('/:id', async (req,res) => {
  try {
    const u = await User.findById(req.params.id);
    if(!u) return res.status(404).json({ error:'User not found' });
    res.json({ user:u });
  } catch(e){ console.error(e); res.status(500).json({ error:'Server error' }); }
});

module.exports = router;
