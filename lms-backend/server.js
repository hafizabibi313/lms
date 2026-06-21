// server.js
// ─────────────────────────────────────────────
//   LMS Backend — Main Entry Point
// ─────────────────────────────────────────────

require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const path       = require('path');
const rateLimit  = require('express-rate-limit');
const { createServer } = require('http');

// ── Database Connection (runs on import) ──────
require('./config/db');

const app        = express();
const httpServer = createServer(app);
const PORT       = process.env.PORT || 5000;

// ─────────────────────────────────────────────
//   MIDDLEWARE
// ─────────────────────────────────────────────

// Security headers
app.use(helmet());

// CORS — allow only frontend origin
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods:     ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));

// Parse JSON bodies
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// HTTP request logger
app.use(morgan('dev'));

// Serve uploaded files as static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Global rate limiter — 100 requests per minute per IP
app.use(rateLimit({
  windowMs: 60 * 1000,
  max:      100,
  message:  { success: false, message: 'Too many requests. Please slow down.' }
}));

// ─────────────────────────────────────────────
//   ROUTES
// ─────────────────────────────────────────────
app.use('/api/v1/auth',        require('./routes/authRoutes'));
app.use('/api/v1/users',       require('./routes/userRoutes'));
app.use('/api/v1/courses',     require('./routes/courseRoutes'));
app.use('/api/v1/materials',   require('./routes/materialRoutes'));
app.use('/api/v1/quizzes',     require('./routes/quizRoutes'));
app.use('/api/v1/assignments', require('./routes/assignmentRoutes'));
app.use('/api/v1/attendance',  require('./routes/attendanceRoutes'));
app.use('/api/v1/grades',      require('./routes/gradeRoutes'));
app.use('/api/v1/messages',    require('./routes/messageRoutes'));
app.use('/api/v1/feedback',    require('./routes/feedbackRoutes'));
app.use('/api/v1/admin',       require('./routes/adminRoutes'));

// ─────────────────────────────────────────────
//   HEALTH CHECK
// ─────────────────────────────────────────────
app.get('/api/v1/health', (req, res) => {
  res.json({
    success: true,
    message: 'LMS API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ─────────────────────────────────────────────
//   404 HANDLER
// ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// ─────────────────────────────────────────────
//   GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('💥 Unhandled Error:', err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred.'
      : err.message
  });
});

// ─────────────────────────────────────────────
//   START SERVER
// ─────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`\n🚀  LMS Server running on http://localhost:${PORT}`);
  console.log(`📚  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗  API Base:    http://localhost:${PORT}/api/v1\n`);
});

module.exports = app;
