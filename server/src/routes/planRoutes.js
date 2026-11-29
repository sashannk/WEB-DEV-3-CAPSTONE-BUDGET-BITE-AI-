const router = require('express').Router();
const c = require('../controllers/planController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/generate', c.generate);
router.route('/').get(c.list).post(c.create);
router.route('/:id').get(c.getOne).put(c.update).delete(c.remove);
router.get('/:id/grocery', c.grocery);

module.exports = router;
