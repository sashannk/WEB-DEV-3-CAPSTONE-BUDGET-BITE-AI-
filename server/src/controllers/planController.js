const MealPlan = require('../models/MealPlan');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generatePlan } = require('../services/aiService');
const { mergeGroceries } = require('../services/groceryService');

const parseAllergies = (value) => {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return [...new Set(list.map((a) => String(a).trim().toLowerCase()).filter(Boolean))].slice(0, 10);
};

function readPreferences(body) {
  const dailyBudget = Number(body.dailyBudget);
  if (!Number.isFinite(dailyBudget) || dailyBudget < 30 || dailyBudget > 5000) {
    throw ApiError.badRequest('Daily budget must be a number between ₹30 and ₹5000');
  }
  if (!['veg', 'non-veg'].includes(body.diet)) throw ApiError.badRequest('Diet must be "veg" or "non-veg"');
  if (!['none', 'kettle', 'full'].includes(body.cookingFacility)) {
    throw ApiError.badRequest('Cooking facility must be "none", "kettle" or "full"');
  }
  return {
    dailyBudget: Math.round(dailyBudget),
    diet: body.diet,
    cookingFacility: body.cookingFacility,
    highProtein: Boolean(body.highProtein),
    allergies: parseAllergies(body.allergies),
  };
}

// POST /api/plans/generate - asks the AI service, returns a draft (not saved yet)
exports.generate = asyncHandler(async (req, res) => {
  const prefs = readPreferences(req.body);
  const generated = await generatePlan(prefs);
  // Build a throwaway document so derived costs are computed by the same schema logic
  const draft = new MealPlan({
    user: req.user._id,
    title: 'My weekly plan',
    ...prefs,
    days: generated.days,
    source: generated.source,
    notes: generated.notes,
  });
  await draft.validate();
  res.json({ success: true, plan: draft.toJSON() });
});

// POST /api/plans - save a plan
exports.create = asyncHandler(async (req, res) => {
  const prefs = readPreferences(req.body);
  const { title, days, source, notes } = req.body;
  const plan = await MealPlan.create({
    user: req.user._id,
    title,
    ...prefs,
    days,
    source: ['ai', 'fallback', 'manual'].includes(source) ? source : 'manual',
    notes,
  });
  res.status(201).json({ success: true, plan });
});

// GET /api/plans
exports.list = asyncHandler(async (req, res) => {
  const plans = await MealPlan.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, count: plans.length, plans });
});

// helper: fetch a plan owned by the current user or 404
async function ownedPlan(req) {
  const plan = await MealPlan.findOne({ _id: req.params.id, user: req.user._id });
  if (!plan) throw ApiError.notFound('Meal plan not found');
  return plan;
}

// GET /api/plans/:id
exports.getOne = asyncHandler(async (req, res) => {
  res.json({ success: true, plan: await ownedPlan(req) });
});

// PUT /api/plans/:id - edit
exports.update = asyncHandler(async (req, res) => {
  const plan = await ownedPlan(req);
  const allowed = ['title', 'notes', 'dailyBudget', 'diet', 'allergies', 'cookingFacility', 'highProtein', 'days'];
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) plan.set(k, k === 'allergies' ? parseAllergies(req.body[k]) : req.body[k]);
  });
  await plan.save();
  res.json({ success: true, plan });
});

// DELETE /api/plans/:id
exports.remove = asyncHandler(async (req, res) => {
  const plan = await ownedPlan(req);
  await plan.deleteOne();
  res.json({ success: true, message: 'Plan deleted' });
});

// GET /api/plans/:id/grocery - grocery list for one saved plan
exports.grocery = asyncHandler(async (req, res) => {
  const plan = await ownedPlan(req);
  const items = await mergeGroceries(req.user._id, [plan._id]);
  res.json({ success: true, plans: [{ _id: plan._id, title: plan.title }], items });
});
