const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const { connectDB } = require('./config/database');
const { createIndexes } = require('./config/indexes');
const { apiLimiter, speedLimiter } = require('./middleware/rateLimiting');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const universityRoutes = require('./routes/universities');
const courseRoutes = require('./routes/courses');
const applicationRoutes = require('./routes/applications');
const documentRoutes = require('./routes/documents');
const resourceRoutes = require('./routes/resources');
const taskRoutes = require('./routes/tasks');
const dashboardRoutes = require('./routes/dashboard');
const countryRoutes = require('./routes/countries');
const intakeRoutes = require('./routes/intakes');
const logRoutes = require('./routes/logs');
const reportRoutes = require('./routes/reports');
const commissionRoutes = require('./routes/commissions');
const escalationRoutes = require('./routes/escalations');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { sanitizeInput } = require('./middleware/validation');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// Rate limiting
app.use(apiLimiter);
app.use(speedLimiter);

app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(morgan('combined'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(sanitizeInput);

app.use('/uploads', express.static('uploads'));

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Educational CRM API is running',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/universities', universityRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/countries', countryRoutes);
app.use('/api/intakes', intakeRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/commissions', commissionRoutes);
app.use('/api/escalations', escalationRoutes);

app.use('/api', notFoundHandler);

app.use('*', notFoundHandler);

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    
    // Create database indexes on startup
    if (process.env.NODE_ENV !== 'test') {
      try {
        await createIndexes();
      } catch (error) {
        console.warn('Warning: Failed to create some indexes:', error.message);
        // Don't fail startup if indexes can't be created
      }
    }
    
    // Start cron jobs
    if (process.env.NODE_ENV !== 'test') {
      const { startCourseStatusJob } = require('./jobs/updateCourseStatus');
      startCourseStatusJob();
    }
    
    if (process.env.NODE_ENV !== 'test') {
      app.listen(PORT, () => {
        console.log(`Educational CRM API server running on port ${PORT}`);
      });
    }
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = app;