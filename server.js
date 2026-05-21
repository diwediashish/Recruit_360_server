require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

// Database Connection
const DB = process.env.DATABASE_URI;
if (DB) {
  mongoose.connect(DB)
    .then(() => console.log('📁 Database connection successful!'))
    .catch(err => {
      console.error('❌ Database connection failed:', err.message);
    });
} else {
  console.warn('⚠️ Warning: DATABASE_URI is not defined in the environment variables.');
}

// --- Server Init ---
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', err => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', err => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});
