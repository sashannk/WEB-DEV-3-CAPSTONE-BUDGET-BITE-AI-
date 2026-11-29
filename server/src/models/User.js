const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const DIETS = ['veg', 'non-veg'];
const COOKING = ['none', 'kettle', 'full'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    preferences: {
      dailyBudget: { type: Number, default: 150, min: [30, 'Budget must be at least ₹30'], max: [5000, 'Budget cannot exceed ₹5000'] },
      diet: { type: String, enum: DIETS, default: 'veg' },
      allergies: { type: [String], default: [] },
      cookingFacility: { type: String, enum: COOKING, default: 'kettle' },
      highProtein: { type: Boolean, default: false },
    },
    // hashed refresh tokens (one per active session, newest last)
    refreshTokens: { type: [String], default: [], select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.refreshTokens;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
module.exports.DIETS = DIETS;
module.exports.COOKING = COOKING;
