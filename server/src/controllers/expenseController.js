const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const MealPlan = require('../models/MealPlan');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const DAY_MS = 24 * 60 * 60 * 1000;

// Monday 00:00 UTC of the week containing `date`
function weekStart(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dow = d.getUTCDay() || 7;
  return new Date(d.getTime() - (dow - 1) * DAY_MS);
}

// ISO week-year + week number, same convention as MongoDB's $isoWeekYear / $isoWeek
function isoWeekKey(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / DAY_MS + 1) / 7);
  return `${d.getUTCFullYear()}-${week}`;
}

async function assertOwnPlan(planId, userId) {
  if (!planId) return null;
  const plan = await MealPlan.findOne({ _id: planId, user: userId }).select('_id');
  if (!plan) throw ApiError.badRequest('Linked plan not found');
  return plan._id;
}

// POST /api/expenses
exports.create = asyncHandler(async (req, res) => {
  const { amount, category, note, date, plan } = req.body;
  const expense = await Expense.create({
    user: req.user._id,
    plan: await assertOwnPlan(plan, req.user._id),
    amount,
    category,
    note,
    date: date || undefined,
  });
  res.status(201).json({ success: true, expense });
});

// GET /api/expenses?limit=50
exports.list = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const expenses = await Expense.find({ user: req.user._id })
    .sort({ date: -1, createdAt: -1 })
    .limit(limit)
    .populate('plan', 'title');
  res.json({ success: true, count: expenses.length, expenses });
});

// PUT /api/expenses/:id
exports.update = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });
  if (!expense) throw ApiError.notFound('Expense not found');
  ['amount', 'category', 'note', 'date'].forEach((k) => {
    if (req.body[k] !== undefined) expense.set(k, req.body[k]);
  });
  if (req.body.plan !== undefined) expense.plan = await assertOwnPlan(req.body.plan, req.user._id);
  await expense.save();
  res.json({ success: true, expense });
});

// DELETE /api/expenses/:id
exports.remove = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!expense) throw ApiError.notFound('Expense not found');
  res.json({ success: true, message: 'Expense deleted' });
});

// GET /api/expenses/summary?weeks=8
// Weekly spend tracker built with aggregation pipelines, compared against the weekly budget.
exports.summary = asyncHandler(async (req, res) => {
  const weeks = Math.min(Math.max(Number(req.query.weeks) || 8, 1), 26);
  const userId = new mongoose.Types.ObjectId(req.user._id);
  const now = new Date();
  const thisWeekStart = weekStart(now);
  const since = new Date(thisWeekStart.getTime() - (weeks - 1) * 7 * DAY_MS);
  const weeklyBudget = req.user.preferences.dailyBudget * 7;

  const [weekly, byCategory] = await Promise.all([
    // total spend per ISO week
    Expense.aggregate([
      { $match: { user: userId, date: { $gte: since } } },
      {
        $group: {
          _id: { y: { $isoWeekYear: '$date' }, w: { $isoWeek: '$date' } },
          spent: { $sum: '$amount' },
          entries: { $sum: 1 },
        },
      },
    ]),
    // this week's spend split by category
    Expense.aggregate([
      { $match: { user: userId, date: { $gte: thisWeekStart } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, entries: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $project: { _id: 0, category: '$_id', total: 1, entries: 1 } },
    ]),
  ]);

  const spentByWeek = new Map(weekly.map((w) => [`${w._id.y}-${w._id.w}`, w]));
  const series = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = new Date(thisWeekStart.getTime() - i * 7 * DAY_MS);
    const hit = spentByWeek.get(isoWeekKey(start));
    const spent = hit ? hit.spent : 0;
    series.push({
      weekStart: start.toISOString(),
      spent,
      entries: hit ? hit.entries : 0,
      budget: weeklyBudget,
      remaining: weeklyBudget - spent,
      overBudget: spent > weeklyBudget,
    });
  }

  const current = series[series.length - 1];
  const dayOfWeek = now.getUTCDay() || 7;
  res.json({
    success: true,
    weeklyBudget,
    dailyBudget: req.user.preferences.dailyBudget,
    thisWeek: {
      spent: current.spent,
      remaining: current.remaining,
      dailyAverage: Math.round(current.spent / dayOfWeek),
      daysLeft: 7 - dayOfWeek,
      byCategory,
    },
    weekly: series,
  });
});
