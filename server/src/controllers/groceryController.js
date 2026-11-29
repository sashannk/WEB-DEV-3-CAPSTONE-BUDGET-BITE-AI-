const MealPlan = require('../models/MealPlan');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { mergeGroceries } = require('../services/groceryService');

// POST /api/grocery/merge  { planIds: [...] }  -> one grocery list merged from several saved plans
exports.merge = asyncHandler(async (req, res) => {
  const { planIds } = req.body;
  if (!Array.isArray(planIds) || planIds.length === 0) throw ApiError.badRequest('Select at least one plan');
  if (planIds.length > 10) throw ApiError.badRequest('You can merge up to 10 plans at a time');

  const plans = await MealPlan.find({ _id: { $in: planIds }, user: req.user._id }).select('title');
  if (plans.length === 0) throw ApiError.notFound('None of those plans were found');

  const items = await mergeGroceries(req.user._id, plans.map((p) => p._id));
  res.json({
    success: true,
    plans: plans.map((p) => ({ _id: p._id, title: p.title })),
    count: items.length,
    items,
  });
});
