// Usage: npm run seed  -> creates an admin and a demo user (idempotent)
const config = require('./config/env');
const connectDB = require('./config/db');
const mongoose = require('mongoose');
const User = require('./models/User');
const MealPlan = require('./models/MealPlan');
const Expense = require('./models/Expense');

async function upsertUser({ name, email, password, role }) {
  let user = await User.findOne({ email });
  if (user) {
    console.log(`exists: ${email}`);
    return user;
  }
  user = await User.create({ name, email, password, role });
  console.log(`created ${role}: ${email}`);
  return user;
}

(async () => {
  await connectDB();
  await User.init(); // make sure indexes exist
  await MealPlan.init();
  await Expense.init();

  await upsertUser({
    name: process.env.ADMIN_NAME || 'BudgetBite Admin',
    email: (process.env.ADMIN_EMAIL || 'admin@budgetbite.test').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'Admin@12345',
    role: 'admin',
  });
  await upsertUser({ name: 'Demo Student', email: 'student@budgetbite.test', password: 'Student@123', role: 'user' });

  console.log(`Seed complete (${config.mongoUri})`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
