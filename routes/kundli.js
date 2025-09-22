const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { demoGenerateKundli, demoGenerateDailyHoroscope } = require('../utils/kundliHelper');

// Generate kundli for a user (demo)
router.get('/generate/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if(!user) return res.status(404).json({ error:'User not found' });
    const { kundli, summary } = demoGenerateKundli(user.dob, user.tob, user.place);
    res.json({ kundli, summary });
  } catch(err) { console.error(err); res.status(500).json({ error:'Server error' }); }
});

// Daily horoscope demo
router.get('/daily/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if(!user) return res.status(404).json({ error:'User not found' });
    const { kundli } = demoGenerateKundli(user.dob, user.tob, user.place);
    const tips = demoGenerateDailyHoroscope(kundli, new Date().toISOString().slice(0,10));
    res.json({ date: new Date().toISOString().slice(0,10), tips });
  } catch(err) { console.error(err); res.status(500).json({ error:'Server error' }); }
});

module.exports = router;
