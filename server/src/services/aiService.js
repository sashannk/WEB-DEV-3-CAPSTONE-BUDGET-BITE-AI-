const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const { fallbackPlan, DAYS } = require('./fallbackPlanner');

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];
const CATEGORIES = ['produce', 'grains', 'dairy', 'protein', 'pantry', 'other'];
const FACILITY_TEXT = {
  none: 'no cooking at all (only no-cook / ready-to-eat / mess food)',
  kettle: 'only an electric kettle or a basic induction plate (no full cooking)',
  full: 'a full kitchen with stove or gas',
};

function buildPrompt({ dailyBudget, diet, allergies, cookingFacility, highProtein }) {
  return `You are a nutritionist who plans cheap, healthy Indian hostel meals for students.
Create a 7-day meal plan (Monday to Sunday) with breakfast, lunch and dinner each day.

Constraints:
- Daily budget: INR ${dailyBudget} per person. The three meals of each day must add up to at most INR ${dailyBudget}.
- Diet: ${diet === 'veg' ? 'strictly vegetarian (no egg, fish or meat)' : 'strictly non-vegetarian (every meal includes egg, fish or meat)'}.
- FIT / high-protein mode: ${highProtein ? 'enabled. Every meal must be protein-rich and include an accurate proteinGrams value of at least 10.' : 'disabled'}.
- Allergies to avoid completely: ${allergies.length ? allergies.join(', ') : 'none'}.
- Cooking facility: ${FACILITY_TEXT[cookingFacility]}.
- Use cheap, easily available ingredients. Avoid repeating the same meal more than twice in the week.

Reply with ONLY valid JSON (no markdown, no commentary) in exactly this shape:
{"days":[{"day":"Monday","meals":[{"type":"breakfast","name":"string","estCost":0,"proteinGrams":0,"tags":["string"],"ingredients":[{"name":"string","quantity":0,"unit":"g|ml|pcs|tbsp|tsp","category":"produce|grains|dairy|protein|pantry|other"}]}]}]}
estCost is a whole number in INR for one person. quantity is a number for one person. Include 3 meals per day in order breakfast, lunch, dinner.`;
}

async function callGemini(prompt) {
  const model = config.ai.model || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.ai.apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.8, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
}

async function callAnthropic(prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.ai.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.ai.model || 'claude-haiku-4-5',
      max_tokens: 6000,
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data.content?.map((b) => b.text || '').join('') || '';
}

function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI reply contained no JSON');
  return JSON.parse(text.slice(start, end + 1));
}

// Never trust model output: coerce it into the exact shape the MealPlan schema expects.
function normalise(raw) {
  if (!Array.isArray(raw?.days) || raw.days.length < 7) throw new Error('AI plan did not contain 7 days');
  const days = DAYS.map((day, i) => {
    const src = raw.days[i];
    const meals = MEAL_TYPES.map((type, j) => {
      const m = src?.meals?.find((x) => x.type === type) || src?.meals?.[j];
      if (!m || !m.name) throw new Error(`Missing ${type} on ${day}`);
      return {
        type,
        name: String(m.name).slice(0, 90),
        estCost: Math.max(0, Math.round(Number(m.estCost) || 0)),
        proteinGrams: Math.max(0, Math.round(Number(m.proteinGrams) || 0)),
        tags: Array.isArray(m.tags) ? m.tags.map(String).slice(0, 3) : [],
        ingredients: (Array.isArray(m.ingredients) ? m.ingredients : [])
          .filter((ing) => ing && ing.name)
          .slice(0, 12)
          .map((ing) => ({
            name: String(ing.name).slice(0, 60),
            quantity: Math.max(0, Number(ing.quantity) || 1),
            unit: String(ing.unit || 'pcs').slice(0, 12),
            category: CATEGORIES.includes(ing.category) ? ing.category : 'other',
          })),
      };
    });
    return { day, meals };
  });
  return { days, notes: '' };
}

/**
 * Ask the AI service for a 7-day plan. If no key is configured, or the call fails,
 * the deterministic smart planner is used so the app always responds.
 */
async function generatePlan(input) {
  if (config.ai.apiKey) {
    try {
      const prompt = buildPrompt(input);
      const text = config.ai.provider === 'anthropic' ? await callAnthropic(prompt) : await callGemini(prompt);
      return { ...normalise(extractJson(text)), source: 'ai' };
    } catch (err) {
      console.warn(`[ai] falling back to built-in planner: ${err.message}`);
    }
  }
  try {
    return { ...fallbackPlan(input), source: 'fallback' };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.unprocessable('Could not build a plan for those preferences');
  }
}

module.exports = { generatePlan };
