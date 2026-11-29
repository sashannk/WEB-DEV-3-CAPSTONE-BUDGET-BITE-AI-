const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = ['groceries', 'mess', 'eating-out', 'snacks', 'other'];

const expenseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // optional relationship: which saved plan this spend belongs to
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'MealPlan', default: null },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be at least ₹1'],
      max: [100000, 'Amount looks too high'],
    },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: 'groceries' },
    note: { type: String, trim: true, maxlength: 120, default: '' },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// indexes: per-user timeline queries and the weekly aggregation both start with { user, date }
expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, category: 1 });

expenseSchema.set('toJSON', { versionKey: false });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
