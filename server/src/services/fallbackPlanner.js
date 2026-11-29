const { catalogue, LEVEL } = require('./catalogue');
const ApiError = require('../utils/ApiError');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Map what a student types ("curd", "groundnut"...) to the allergen tags used in the catalogue.
const ALLERGEN_SYNONYMS = {
  dairy: ['dairy', 'milk', 'lactose', 'curd', 'yogurt', 'paneer', 'butter', 'ghee', 'cheese'],
  gluten: ['gluten', 'wheat', 'maida', 'bread', 'roti'],
  peanut: ['peanut', 'peanuts', 'groundnut', 'groundnuts'],
  egg: ['egg', 'eggs'],
  soy: ['soy', 'soya', 'soybean'],
  nuts: ['nuts', 'cashew', 'almond', 'walnut'],
  fish: ['fish', 'seafood', 'prawn'],
};

function allergenTags(allergies) {
  const terms = allergies.map((a) => a.toLowerCase().trim()).filter(Boolean);
  const tags = new Set();
  terms.forEach((t) => {
    Object.entries(ALLERGEN_SYNONYMS).forEach(([tag, words]) => {
      if (words.includes(t)) tags.add(tag);
    });
  });
  return { terms, tags };
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function eligible(input) {
  const { terms, tags } = allergenTags(input.allergies || []);
  return catalogue.filter((m) => {
    // A non-veg plan must actually contain non-vegetarian dishes. Previously
    // it accepted the entire catalogue, so vegetarian food often won on price.
    if (input.diet === 'veg' ? !m.veg : m.veg) return false;
    if (input.highProtein && m.proteinGrams < 10) return false;
    if (LEVEL[m.min] > LEVEL[input.cookingFacility]) return false;
    if (m.allergens.some((a) => tags.has(a))) return false;
    // raw substring check as a safety net for unusual allergy words
    const haystack = `${m.name} ${m.ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
    if (terms.some((t) => t.length > 2 && haystack.includes(t))) return false;
    return true;
  });
}

const toMeal = (type, m) => ({
  type,
  name: m.name,
  estCost: m.estCost,
  proteinGrams: m.proteinGrams,
  tags: m.tags,
  ingredients: m.ingredients.map((i) => ({ ...i })),
});

function pickDay(pools, budget, used) {
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < 80; i += 1) {
    const b = pools.breakfast[Math.floor(Math.random() * pools.breakfast.length)];
    const l = pools.main[Math.floor(Math.random() * pools.main.length)];
    const d = pools.main[Math.floor(Math.random() * pools.main.length)];
    if (l === d) continue;
    const total = b.estCost + l.estCost + d.estCost;
    if (total > budget) continue;
    // prefer plans that use the budget well, and avoid repeats across the week
    const repeats = [b, l, d].filter((m) => used.has(m.name)).length;
    const score = total / budget - repeats * 0.35 + Math.random() * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = [b, l, d];
    }
  }
  if (best) return { picks: best, over: false };

  // Budget too tight: fall back to the cheapest combination and flag it.
  const cheap = (arr) => [...arr].sort((x, y) => x.estCost - y.estCost);
  const b = cheap(pools.breakfast)[0];
  const [l, d] = [cheap(pools.main)[0], cheap(pools.main)[1] || cheap(pools.main)[0]];
  return { picks: [b, l, d], over: true };
}

function fallbackPlan(input) {
  const pool = eligible(input);
  const pools = {
    breakfast: pool.filter((m) => m.kind === 'breakfast'),
    main: pool.filter((m) => m.kind === 'main'),
  };
  if (!pools.breakfast.length || !pools.main.length) {
    throw ApiError.unprocessable(
      'No meals match this combination of diet, allergies and cooking facility. Try relaxing one of them.'
    );
  }
  // shuffle so repeated requests give different weeks
  pools.breakfast = shuffle(pools.breakfast);
  pools.main = shuffle(pools.main);

  const used = new Set();
  let anyOver = false;
  const days = DAYS.map((day) => {
    const { picks, over } = pickDay(pools, input.dailyBudget, used);
    anyOver = anyOver || over;
    picks.forEach((m) => used.add(m.name));
    const [b, l, d] = picks;
    return { day, meals: [toMeal('breakfast', b), toMeal('lunch', l), toMeal('dinner', d)] };
  });

  return {
    days,
    notes: anyOver
      ? `₹${input.dailyBudget}/day is very tight for these preferences. Some days use the cheapest meals and may still exceed your budget.`
      : '',
  };
}

module.exports = { fallbackPlan, DAYS };
