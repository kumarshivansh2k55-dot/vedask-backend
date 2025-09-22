const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String },              // optional
  phone: { type: String },              // optional
  dob: { type: String },                // ISO date string
  tob: { type: String },                // time string e.g. "06:32"
  place: { type: String },
  createdAt: { type: Date, default: Date.now },
  passwordHash: { type: String }        // optional for simple auth
});

module.exports = mongoose.model('User', UserSchema);
