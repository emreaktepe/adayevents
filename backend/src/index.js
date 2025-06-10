const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

// Routes - Auth removed, handled by Supabase
const onboardingRoutes = require('./routes/onboarding');
const achievementRoutes = require('./routes/achievement');
const addressRoutes = require('./routes/address');
const adminNoteRoutes = require('./routes/adminNote');

app.use('/api/onboarding', onboardingRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/admin-notes', adminNoteRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Alumni Backend API is running - Supabase Auth Only',
    timestamp: new Date().toISOString(),
    auth: 'Supabase'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Alumni Backend Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔐 Authentication: Supabase Auth Only`);
}); 