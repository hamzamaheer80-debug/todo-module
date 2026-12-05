const router = require('express').Router();
const validate = require('../middlewares/validate');
const { protect } = require('../middlewares/auth');
const schema = require('../validations/user.validation');
const user = require('../controllers/user.controller');

router.use(protect);

router.get('/profile', user.getProfile);
router.patch('/profile', validate(schema.updateProfile), user.updateProfile);
router.patch('/change-password', validate(schema.changePassword), user.changePassword);

module.exports = router;
