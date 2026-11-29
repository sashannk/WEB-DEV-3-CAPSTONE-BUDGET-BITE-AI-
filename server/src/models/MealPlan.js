const mongoose = require('mongoose');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];
const CATEGORIES = ['produce', 'grains', 'dairy', 'protein', 'pantry', 'other'];

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Ingredient name is required'], trim: true, maxlength: 60 },
    quantity: { type: Number, required: true, min: [0, 'Quantity cannot be negative'] },
    unit: { type: String, trim: true, default: 'pcs', maxlength: 12 },
    category: { type: String, enum: CATEGORIES, default: 'pantry' },
  },
  { _id: false }
);

const mealSchema = new mongoose.Schema(
  {
    type: { type: String, enum: MEAL_TYPES, required: true },
    name: { type: String, required: [true, 'Meal name is required'], trim: true, maxlength: 90 },
    estCost: { type: Number, required: true, min: [0, 'Cost cannot be negative'], max: [5000, 'Cost looks too high'] },
    proteinGrams: { type: Number, default: 0, min: 0, max: 500 },
    tags: { type: [String], default: [] },
    ingredients: { type: [ingredientSchema], default: [] },
  },
  { _id: false }
);

const daySchema = new mongoose.Schema(
  {
    day: { type: String, enum: DAYS, required: true },
    meals: { type: [mealSchema], default: [] },
    dayCost: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const mealPlanSchema = new mongoose.Schema(
  {
    // relationship: every plan belongs to a user
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, trim: true, maxlength: 80, default: 'My weekly plan' },
    dailyBudget: { type: Number, required: true, min: [30, 'Budget must be at least ₹30'], max: [5000, 'Budget cannot exceed ₹5000'] },
    diet: { type: String, enum: ['veg', 'non-veg'], required: true },
    allergies: { type: [String], default: [] },
    cookingFacility: { type: String, enum: ['none', 'kettle', 'full'], required: true },
    highProtein: { type: Boolean, default: false },
    days: {
      type: [daySchema],
      validate: [(v) => v.length >= 1 && v.length <= 7, 'A plan needs between 1 and 7 days'],
    },
    totalCost: { type: Number, default: 0 },
    source: { type: String, enum: ['ai', 'fallback', 'manual'], default: 'fallback' },
    notes: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { timestamps: true }
);

// index: fast "my plans, newest first" lookups
mealPlanSchema.index({ user: 1, createdAt: -1 });

mealPlanSchema.virtual('weeklyBudget').get(function weeklyBudget() {
  return this.dailyBudget * 7;
});

// Keep derived costs trustworthy: never rely on the client or the AI for totals.
mealPlanSchema.pre('validate', function recompute(next) {
  let total = 0;
  this.days.forEach((d) => {
    d.dayCost = Math.round(d.meals.reduce((s, m) => s + (Number(m.estCost) || 0), 0));
    total += d.dayCost;
  });
  this.totalCost = total;
  next();
});

mealPlanSchema.set('toJSON', { virtuals: true, versionKey: false });

module.exports = mongoose.model('MealPlan', mealPlanSchema);
module.exports.DAYS = DAYS;
module.exports.MEAL_TYPES = MEAL_TYPES;
module.exports.CATEGORIES = CATEGORIES;
