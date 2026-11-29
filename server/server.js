const config = require('./src/config/env');
const connectDB = require('./src/config/db');
const app = require('./src/app');

(async () => {
  try {
    await connectDB();
    app.listen(config.port, () => {
      console.log(`BudgetBite API running on http://localhost:${config.port}`);
      console.log(config.ai.apiKey ? `AI provider: ${config.ai.provider}` : 'AI key not set: using the built-in smart planner');
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
})();
