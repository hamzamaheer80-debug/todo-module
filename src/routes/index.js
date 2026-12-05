const router = require('express').Router();
const mongoose = require('mongoose');

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    data: { database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' },
  });
});

router.use('/auth', require('./auth.routes'));
router.use('/todos', require('./todo.routes'));
router.use('/users', require('./user.routes'));
router.use('/admin', require('./admin.routes'));

module.exports = router;
