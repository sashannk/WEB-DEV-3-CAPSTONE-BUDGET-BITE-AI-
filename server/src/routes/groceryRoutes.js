const router = require('express').Router();
const c = require('../controllers/groceryController');
const { protect } = require('../middleware/auth');

router.post('/merge', protect, c.merge);

module.exports = router;
