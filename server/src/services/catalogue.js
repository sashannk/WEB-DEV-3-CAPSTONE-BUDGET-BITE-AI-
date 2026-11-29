// Meal catalogue used by the built-in smart planner (works with no API key).
// Costs are approximate INR per person. `min` = minimum cooking facility needed:
// none (no cooking), kettle (kettle / induction basics), full (stove or gas).
const LEVEL = { none: 0, kettle: 1, full: 2 };

const PROTEIN_PER_UNIT = [
  [/chicken/i, 0.27], [/paneer/i, 0.18], [/soya|soy(a)? chunks/i, 0.5],
  [/toor dal|moong dal|rajma|kabuli chana|roasted chana/i, 0.22],
  [/sattu/i, 0.2], [/milk|curd|yogurt/i, 0.035], [/peanut/i, 0.25],
];

function estimateProtein(name, ingredients, tags) {
  const fromIngredients = ingredients.reduce((total, [ingredient, quantity, unit]) => {
    if (/egg/i.test(ingredient)) return total + Number(quantity) * 6.3;
    const match = PROTEIN_PER_UNIT.find(([pattern]) => pattern.test(ingredient));
    return total + (match && unit === 'g' ? Number(quantity) * match[1] : 0);
  }, 0);
  // Prepared options such as an egg roll do not list every protein ingredient.
  const prepared = /egg roll/i.test(name) ? 12 : /egg mayo/i.test(name) ? 14 : 0;
  return Math.max(Math.round(fromIngredients + prepared), tags.includes('High protein') ? 15 : 0);
}

const meal = (kind, name, estCost, min, veg, allergens, tags, ings) => ({
  kind, // 'breakfast' | 'main' (used for lunch and dinner)
  name,
  estCost,
  min,
  veg,
  allergens,
  tags,
  proteinGrams: estimateProtein(name, ings, tags),
  ingredients: ings.map(([n, quantity, unit, category]) => ({ name: n, quantity, unit, category })),
});

const OIL = ['Cooking oil', 1, 'tbsp', 'pantry'];
const SPICE = ['Salt & masala', 1, 'tsp', 'pantry'];

const catalogue = [
  // ---------- breakfasts ----------
  meal('breakfast', 'Aloo paratha & curd', 40, 'full', true, ['gluten', 'dairy'], ['Filling'], [['Wheat flour', 100, 'g', 'grains'], ['Potato', 120, 'g', 'produce'], ['Curd', 100, 'g', 'dairy'], OIL]),
  meal('breakfast', 'Poha with peanuts', 25, 'full', true, ['peanut'], ['Easy prep'], [['Poha', 80, 'g', 'grains'], ['Onion', 40, 'g', 'produce'], ['Peanuts', 20, 'g', 'pantry'], OIL]),
  meal('breakfast', 'Veg upma', 22, 'full', true, ['gluten'], ['Easy prep'], [['Suji (rava)', 70, 'g', 'grains'], ['Onion', 40, 'g', 'produce'], ['Carrot', 30, 'g', 'produce'], OIL]),
  meal('breakfast', 'Besan chilla', 22, 'full', true, [], ['High protein'], [['Besan', 70, 'g', 'grains'], ['Onion', 40, 'g', 'produce'], ['Tomato', 40, 'g', 'produce'], OIL]),
  meal('breakfast', 'Masala oats', 20, 'kettle', true, ['gluten'], ['Easy prep'], [['Rolled oats', 50, 'g', 'grains'], ['Onion', 30, 'g', 'produce'], ['Tomato', 30, 'g', 'produce'], SPICE]),
  meal('breakfast', 'Banana peanut shake', 30, 'none', true, ['dairy', 'peanut'], ['High protein'], [['Banana', 2, 'pcs', 'produce'], ['Milk', 200, 'ml', 'dairy'], ['Peanut butter', 1, 'tbsp', 'pantry']]),
  meal('breakfast', 'Overnight oats with banana', 30, 'none', true, ['gluten', 'dairy'], ['No cook'], [['Rolled oats', 50, 'g', 'grains'], ['Curd', 100, 'g', 'dairy'], ['Banana', 1, 'pcs', 'produce']]),
  meal('breakfast', 'Bread, peanut butter & banana', 25, 'none', true, ['gluten', 'peanut'], ['No cook'], [['Bread', 4, 'pcs', 'grains'], ['Peanut butter', 1.5, 'tbsp', 'pantry'], ['Banana', 1, 'pcs', 'produce']]),
  meal('breakfast', 'Cucumber tomato sandwich', 28, 'none', true, ['gluten', 'dairy'], ['No cook'], [['Bread', 4, 'pcs', 'grains'], ['Cucumber', 60, 'g', 'produce'], ['Tomato', 50, 'g', 'produce'], ['Butter', 1, 'tbsp', 'dairy']]),
  meal('breakfast', 'Roasted chana chaat', 20, 'none', true, [], ['High protein'], [['Roasted chana', 60, 'g', 'protein'], ['Onion', 30, 'g', 'produce'], ['Tomato', 40, 'g', 'produce'], ['Lemon', 0.5, 'pcs', 'produce']]),
  meal('breakfast', 'Murmura bhel', 15, 'none', true, ['peanut'], ['Light'], [['Puffed rice (murmura)', 50, 'g', 'grains'], ['Onion', 30, 'g', 'produce'], ['Peanuts', 15, 'g', 'pantry'], ['Tomato', 30, 'g', 'produce']]),
  // Ready-to-eat options: suitable when the student has no kitchen access.
  meal('breakfast', 'Boiled eggs, fruit & toast', 45, 'none', false, ['egg', 'gluten'], ['High protein', 'No cook'], [['Boiled eggs', 3, 'pcs', 'protein'], ['Banana', 1, 'pcs', 'produce'], ['Bread toast', 2, 'pcs', 'grains']]),
  meal('breakfast', 'Egg mayo sandwich', 50, 'none', false, ['egg', 'gluten'], ['Ready to eat', 'No cook'], [['Boiled eggs', 2, 'pcs', 'protein'], ['Bread', 4, 'pcs', 'grains'], ['Mayonnaise', 1, 'tbsp', 'pantry'], ['Cucumber', 40, 'g', 'produce']]),
  meal('breakfast', 'Chicken sandwich', 65, 'none', false, ['gluten'], ['High protein', 'No cook'], [['Cooked chicken', 80, 'g', 'protein'], ['Bread', 4, 'pcs', 'grains'], ['Cucumber', 40, 'g', 'produce'], ['Tomato', 40, 'g', 'produce']]),
  meal('breakfast', 'Egg bhurji & toast', 35, 'full', false, ['egg', 'gluten'], ['High protein'], [['Eggs', 2, 'pcs', 'protein'], ['Bread', 2, 'pcs', 'grains'], ['Onion', 30, 'g', 'produce'], ['Tomato', 30, 'g', 'produce'], OIL]),
  meal('breakfast', 'Boiled eggs & banana', 30, 'kettle', false, ['egg'], ['High protein'], [['Eggs', 3, 'pcs', 'protein'], ['Banana', 1, 'pcs', 'produce']]),

  // ---------- mains (lunch / dinner) ----------
  meal('main', 'Veg pulao & raita', 45, 'full', true, ['dairy'], ['One pot'], [['Rice', 100, 'g', 'grains'], ['Mixed vegetables', 100, 'g', 'produce'], ['Curd', 100, 'g', 'dairy'], OIL]),
  meal('main', 'Dal fry, roti & salad', 45, 'full', true, ['gluten'], ['Balanced'], [['Toor dal', 60, 'g', 'protein'], ['Wheat flour', 100, 'g', 'grains'], ['Onion', 50, 'g', 'produce'], ['Tomato', 50, 'g', 'produce'], ['Cucumber', 50, 'g', 'produce'], OIL]),
  meal('main', 'Soya curry & rice', 50, 'full', true, ['soy'], ['High protein'], [['Soya chunks', 50, 'g', 'protein'], ['Rice', 100, 'g', 'grains'], ['Onion', 60, 'g', 'produce'], ['Tomato', 60, 'g', 'produce'], OIL]),
  meal('main', 'Rajma chawal', 50, 'full', true, [], ['Comfort'], [['Rajma', 70, 'g', 'protein'], ['Rice', 100, 'g', 'grains'], ['Onion', 60, 'g', 'produce'], ['Tomato', 60, 'g', 'produce'], OIL]),
  meal('main', 'Chole & rice', 50, 'full', true, [], ['Comfort'], [['Kabuli chana', 70, 'g', 'protein'], ['Rice', 100, 'g', 'grains'], ['Onion', 60, 'g', 'produce'], ['Tomato', 60, 'g', 'produce'], OIL]),
  meal('main', 'Veg khichdi & curd', 40, 'full', true, ['dairy'], ['Easy prep'], [['Rice', 70, 'g', 'grains'], ['Moong dal', 40, 'g', 'protein'], ['Mixed vegetables', 80, 'g', 'produce'], ['Curd', 100, 'g', 'dairy'], ['Ghee', 1, 'tsp', 'dairy']]),
  meal('main', 'Dal tadka & rice', 40, 'full', true, ['dairy'], ['Comfort'], [['Toor dal', 60, 'g', 'protein'], ['Rice', 100, 'g', 'grains'], ['Onion', 40, 'g', 'produce'], ['Tomato', 50, 'g', 'produce'], ['Ghee', 1, 'tsp', 'dairy']]),
  meal('main', 'Aloo gobi & roti', 45, 'full', true, ['gluten'], ['Balanced'], [['Potato', 100, 'g', 'produce'], ['Cauliflower', 120, 'g', 'produce'], ['Wheat flour', 100, 'g', 'grains'], OIL, SPICE]),
  meal('main', 'Tomato rice & papad', 35, 'full', true, [], ['Easy prep'], [['Rice', 110, 'g', 'grains'], ['Tomato', 120, 'g', 'produce'], ['Onion', 50, 'g', 'produce'], ['Papad', 2, 'pcs', 'pantry'], OIL]),
  meal('main', 'Sambar rice', 45, 'full', true, [], ['One pot'], [['Rice', 100, 'g', 'grains'], ['Toor dal', 50, 'g', 'protein'], ['Mixed vegetables', 100, 'g', 'produce'], ['Sambar powder', 1, 'tbsp', 'pantry'], OIL]),
  meal('main', 'Lemon rice with peanuts', 35, 'full', true, ['peanut'], ['Easy prep'], [['Rice', 110, 'g', 'grains'], ['Peanuts', 20, 'g', 'pantry'], ['Lemon', 1, 'pcs', 'produce'], OIL]),
  meal('main', 'Soya pulao', 45, 'full', true, ['soy'], ['High protein', 'One pot'], [['Rice', 100, 'g', 'grains'], ['Soya chunks', 40, 'g', 'protein'], ['Mixed vegetables', 80, 'g', 'produce'], OIL]),
  meal('main', 'Palak paneer & roti', 75, 'full', true, ['dairy', 'gluten'], ['High protein'], [['Spinach', 150, 'g', 'produce'], ['Paneer', 80, 'g', 'dairy'], ['Wheat flour', 100, 'g', 'grains'], ['Onion', 50, 'g', 'produce'], OIL]),
  meal('main', 'Paneer bhurji & roti', 70, 'full', true, ['dairy', 'gluten'], ['High protein'], [['Paneer', 100, 'g', 'dairy'], ['Wheat flour', 100, 'g', 'grains'], ['Onion', 50, 'g', 'produce'], ['Tomato', 50, 'g', 'produce'], OIL]),
  meal('main', 'Instant noodles with veggies', 35, 'kettle', true, ['gluten'], ['Easy prep'], [['Instant noodles', 1, 'pcs', 'grains'], ['Mixed vegetables', 60, 'g', 'produce']]),
  meal('main', 'Egg curry & rice', 55, 'full', false, ['egg'], ['High protein'], [['Eggs', 2, 'pcs', 'protein'], ['Rice', 100, 'g', 'grains'], ['Onion', 60, 'g', 'produce'], ['Tomato', 60, 'g', 'produce'], OIL]),
  meal('main', 'Egg fried rice', 50, 'full', false, ['egg', 'soy'], ['One pot'], [['Eggs', 2, 'pcs', 'protein'], ['Rice', 100, 'g', 'grains'], ['Mixed vegetables', 80, 'g', 'produce'], ['Soy sauce', 1, 'tbsp', 'pantry'], OIL]),
  meal('main', 'Omelette & roti', 45, 'full', false, ['egg', 'gluten'], ['High protein'], [['Eggs', 3, 'pcs', 'protein'], ['Wheat flour', 100, 'g', 'grains'], ['Onion', 40, 'g', 'produce'], OIL]),
  meal('main', 'Chicken curry & rice', 90, 'full', false, [], ['High protein'], [['Chicken', 150, 'g', 'protein'], ['Rice', 100, 'g', 'grains'], ['Onion', 70, 'g', 'produce'], ['Tomato', 60, 'g', 'produce'], OIL, ['Masala', 2, 'tsp', 'pantry']]),
  meal('main', 'Chicken biryani (pot)', 110, 'full', false, ['dairy'], ['Treat'], [['Chicken', 150, 'g', 'protein'], ['Rice', 110, 'g', 'grains'], ['Onion', 80, 'g', 'produce'], ['Curd', 50, 'g', 'dairy'], ['Biryani masala', 2, 'tsp', 'pantry'], OIL]),
  meal('main', 'Egg noodles', 45, 'kettle', false, ['egg', 'gluten'], ['Easy prep'], [['Instant noodles', 1, 'pcs', 'grains'], ['Eggs', 2, 'pcs', 'protein'], ['Mixed vegetables', 60, 'g', 'produce']]),
  meal('main', 'Curd rice & pickle', 35, 'none', true, ['dairy'], ['No cook'], [['Cooked rice (mess)', 120, 'g', 'grains'], ['Curd', 200, 'g', 'dairy'], ['Pickle', 1, 'tbsp', 'pantry']]),
  meal('main', 'Mess meal + curd & cucumber', 40, 'none', true, ['dairy'], ['No cook'], [['Curd', 150, 'g', 'dairy'], ['Cucumber', 80, 'g', 'produce']]),
  meal('main', 'Sattu drink & banana', 30, 'none', true, [], ['Cooling', 'No cook'], [['Sattu', 50, 'g', 'grains'], ['Banana', 2, 'pcs', 'produce'], ['Lemon', 1, 'pcs', 'produce']]),
  meal('main', 'Dahi poha bowl', 32, 'none', true, ['dairy', 'peanut'], ['No cook'], [['Poha', 60, 'g', 'grains'], ['Curd', 150, 'g', 'dairy'], ['Peanuts', 15, 'g', 'pantry']]),
  meal('main', 'Paneer sandwich', 55, 'none', true, ['dairy', 'gluten'], ['No cook'], [['Bread', 4, 'pcs', 'grains'], ['Paneer', 60, 'g', 'dairy'], ['Cucumber', 40, 'g', 'produce']]),
  meal('main', 'Fruit & peanut bowl', 50, 'none', true, ['peanut'], ['No cook'], [['Seasonal fruit', 200, 'g', 'produce'], ['Peanuts', 30, 'g', 'pantry'], ['Roasted chana', 30, 'g', 'protein']]),
  meal('main', 'Egg roll', 55, 'none', false, ['egg', 'gluten'], ['Ready to eat', 'No cook'], [['Egg roll', 1, 'pcs', 'protein'], ['Onion', 30, 'g', 'produce'], ['Mint chutney', 1, 'tbsp', 'pantry']]),
  meal('main', 'Chicken rice bowl', 95, 'none', false, [], ['High protein', 'Mess meal'], [['Cooked chicken', 150, 'g', 'protein'], ['Cooked rice', 180, 'g', 'grains'], ['Cucumber', 60, 'g', 'produce']]),
  meal('main', 'Chicken salad wrap', 85, 'none', false, ['gluten'], ['High protein', 'No cook'], [['Cooked chicken', 120, 'g', 'protein'], ['Whole-wheat wrap', 1, 'pcs', 'grains'], ['Lettuce', 50, 'g', 'produce'], ['Tomato', 50, 'g', 'produce']]),
  meal('main', 'Egg salad sandwich', 60, 'none', false, ['egg', 'gluten'], ['Ready to eat', 'No cook'], [['Boiled eggs', 3, 'pcs', 'protein'], ['Bread', 4, 'pcs', 'grains'], ['Cucumber', 50, 'g', 'produce'], ['Tomato', 40, 'g', 'produce']]),
];

module.exports = { catalogue, LEVEL };
