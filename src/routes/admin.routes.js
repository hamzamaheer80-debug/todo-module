const router = require('express').Router();
const validate = require('../middlewares/validate');
const { protect, authorize } = require('../middlewares/auth');
const schema = require('../validations/user.validation');
const admin = require('../controllers/admin.controller');

router.use(protect, authorize('admin'));

router.get('/users', validate(schema.listUsers), admin.getAllUsers);
router.patch('/users/:id/activate', validate(schema.userId), admin.activateUser);
router.patch('/users/:id/deactivate', validate(schema.userId), admin.deactivateUser);

module.exports = router;
