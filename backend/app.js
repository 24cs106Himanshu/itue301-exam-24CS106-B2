const express = require('express');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

const app = express();

// Global middleware pipeline
app.use(
  cors({
    origin: true,
    exposedHeaders: ['X-Cache'],
  })
);
app.use(express.json());
app.use(requestLogger);

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'MediSlot API is running' });
});

// Versioned REST API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// 404 and global error handlers must be registered last
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
