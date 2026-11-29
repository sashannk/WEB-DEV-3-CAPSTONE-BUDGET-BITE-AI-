export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

export const shortDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const FACILITY = {
  none: { label: 'No cooking', hint: 'Mess, canteen, ready-to-eat' },
  kettle: { label: 'Kettle / induction', hint: 'Oats, noodles, boiled eggs' },
  full: { label: 'Full kitchen', hint: 'Stove or gas available' },
};

export const MEAL_ICON = { breakfast: '🌅', lunch: '☀️', dinner: '🌙' };

export const CATEGORY_LABEL = {
  produce: 'Fruits & vegetables',
  grains: 'Grains & flour',
  dairy: 'Dairy',
  protein: 'Protein & pulses',
  pantry: 'Pantry',
  other: 'Other',
};

export const EXPENSE_CATEGORIES = [
  { value: 'groceries', label: 'Groceries' },
  { value: 'mess', label: 'Mess' },
  { value: 'eating-out', label: 'Eating out' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'other', label: 'Other' },
];
