const User = require('../models/User');
const { admin } = require('../config/env');
const logger = require('../utils/logger');

// Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD if it doesn't exist.
async function seedAdmin() {
  if (!admin.email || !admin.password) return;

  const email = admin.email.toLowerCase();
  const user = await User.findOne({ email });

  if (!user) {
    await User.create({ name: admin.name, email, password: admin.password, role: 'admin', isVerified: true });
    logger.info(`Admin account created: ${email}`);
  } else if (user.role !== 'admin') {
    Object.assign(user, { role: 'admin', isVerified: true, isActive: true });
    await user.save();
    logger.info(`${email} promoted to admin`);
  }
}

if (require.main === module) {
  const mongoose = require('mongoose');
  const connectDB = require('../config/db');
  connectDB()
    .then(seedAdmin)
    .catch((err) => console.error(err.message))
    .finally(() => mongoose.disconnect());
}

module.exports = seedAdmin;
