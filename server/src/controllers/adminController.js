const User = require('../models/User');
const MealPlan = require('../models/MealPlan');
const Expense = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/admin/users - users with their plan counts ($lookup aggregation)
exports.listUsers = asyncHandler(async (_req, res) => {
  const users = await User.aggregate([
    {
      $lookup: {
        from: MealPlan.collection.name,
        localField: '_id',
        foreignField: 'user',
        as: 'plans',
      },
    },
    {
      $project: {
        name: 1,
        email: 1,
        role: 1,
        createdAt: 1,
        'preferences.dailyBudget': 1,
        'preferences.diet': 1,
        planCount: { $size: '$plans' },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);
  res.json({ success: true, count: users.length, users });
});

// GET /api/admin/stats
exports.stats = asyncHandler(async (_req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, newUsers, planStats, dietSplit, spend] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    MealPlan.aggregate([
      { $group: { _id: null, plans: { $sum: 1 }, avgDailyBudget: { $avg: '$dailyBudget' }, avgWeeklyCost: { $avg: '$totalCost' } } },
    ]),
    MealPlan.aggregate([{ $group: { _id: '$diet', count: { $sum: 1 } } }, { $project: { _id: 0, diet: '$_id', count: 1 } }]),
    Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' }, entries: { $sum: 1 } } }]),
  ]);

  const p = planStats[0] || {};
  res.json({
    success: true,
    stats: {
      users,
      newUsers,
      plans: p.plans || 0,
      avgDailyBudget: Math.round(p.avgDailyBudget || 0),
      avgWeeklyCost: Math.round(p.avgWeeklyCost || 0),
      totalTracked: spend[0]?.total || 0,
      expenseEntries: spend[0]?.entries || 0,
      dietSplit,
    },
  });
});

// PATCH /api/admin/users/:id/role
exports.setRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) throw ApiError.badRequest('Role must be "user" or "admin"');
  if (req.params.id === req.user.id) throw ApiError.badRequest('You cannot change your own role');

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
  if (!user) throw ApiError.notFound('User not found');
  res.json({ success: true, user });
});

// DELETE /api/admin/users/:id - removes the user and everything they own
exports.deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw ApiError.badRequest('You cannot delete your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  await Promise.all([
    MealPlan.deleteMany({ user: user._id }),
    Expense.deleteMany({ user: user._id }),
    user.deleteOne(),
  ]);
  res.json({ success: true, message: 'User and their data deleted' });
});
