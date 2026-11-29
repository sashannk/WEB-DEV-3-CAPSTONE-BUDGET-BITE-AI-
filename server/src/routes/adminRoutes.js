const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// RBAC: every admin route needs a valid token AND the admin role
router.use(protect, authorize('admin'));

router.get('/stats', c.stats);
router.get('/users', c.listUsers);
router.patch('/users/:id/role', c.setRole);
router.delete('/users/:id', c.deleteUser);

module.exports = router;
