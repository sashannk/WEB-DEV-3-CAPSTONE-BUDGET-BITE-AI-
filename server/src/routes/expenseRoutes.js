const router = require('express').Router();
const c = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/summary', c.summary); // must be declared before '/:id'
router.route('/').get(c.list).post(c.create);
router.route('/:id').put(c.update).delete(c.remove);

module.exports = router;
