const router = require('express').Router();
const validate = require('../middlewares/validate');
const { authLimiter } = require('../middlewares/rateLimiter');
const schema = require('../validations/auth.validation');
const auth = require('../controllers/auth.controller');

router.use(authLimiter);

router.post('/signup', validate(schema.signup), auth.signup);
router.post('/verify-account', validate(schema.verifyAccount), auth.verifyAccount);
router.post('/resend-verification', validate(schema.emailOnly), auth.resendVerification);
router.post('/login', validate(schema.login), auth.login);
router.post('/forgot-password', validate(schema.emailOnly), auth.forgotPassword);
router.post('/reset-password', validate(schema.resetPassword), auth.resetPassword);
router.post('/refresh-token', validate(schema.refreshToken), auth.refreshToken);
router.post('/logout', validate(schema.refreshToken), auth.logout);

module.exports = router;
