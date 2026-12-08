require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

// Register EventEmitter background listeners once at server startup
require('./listeners/reminderListener');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`MediSlot backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
