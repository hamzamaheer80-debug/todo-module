const { port } = require('./config/env');
const app = require('./app');
const connectDB = require('./config/db');
const seedAdmin = require('./scripts/seedAdmin');

async function start() {
  try {
    await connectDB();
    await seedAdmin();
    app.listen(port, () => console.log(`Server running on port ${port}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
