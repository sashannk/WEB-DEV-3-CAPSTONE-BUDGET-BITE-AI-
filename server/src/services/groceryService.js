const mongoose = require('mongoose');
const MealPlan = require('../models/MealPlan');

/**
 * Aggregation pipeline: merges the ingredients of one or more saved plans into a single
 * grocery list (same ingredient + unit is summed across every meal, day and plan).
 */
async function mergeGroceries(userId, planIds) {
  const ids = planIds.map((id) => new mongoose.Types.ObjectId(id));
  return MealPlan.aggregate([
    { $match: { _id: { $in: ids }, user: new mongoose.Types.ObjectId(userId) } },
    { $unwind: '$days' },
    { $unwind: '$days.meals' },
    { $unwind: '$days.meals.ingredients' },
    {
      $group: {
        _id: {
          name: { $toLower: '$days.meals.ingredients.name' },
          unit: '$days.meals.ingredients.unit',
        },
        name: { $first: '$days.meals.ingredients.name' },
        category: { $first: '$days.meals.ingredients.category' },
        quantity: { $sum: '$days.meals.ingredients.quantity' },
        uses: { $sum: 1 },
        plans: { $addToSet: '$title' },
      },
    },
    {
      $project: {
        _id: 0,
        key: { $concat: ['$_id.name', '|', '$_id.unit'] },
        name: 1,
        unit: '$_id.unit',
        category: 1,
        quantity: { $round: ['$quantity', 1] },
        uses: 1,
        plans: 1,
      },
    },
    { $sort: { category: 1, name: 1 } },
  ]);
}

module.exports = { mergeGroceries };
