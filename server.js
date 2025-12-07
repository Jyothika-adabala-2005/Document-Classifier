/**
 * Document Classifier Server
 * 
 * Main server file for the Document Classifier application.
 * Sets up Express server, middleware, routes, and static file serving.
 * 
 * @module server
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { router: uploadRouter } = require('./routes/upload');

// Initialize Express application
const app = express();

// Configuration from environment variables with defaults
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

/**
 * Middleware Configuration
 */

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory (CSS, JS, images)
app.use('/public', express.static(path.join(__dirname, 'public')));

// Serve HTML views
app.use('/views', express.static(path.join(__dirname, 'views')));

// Request logging middleware (development)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });
}

/**
 * Routes Configuration
 */

// Home route - serve the upload interface
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// Results page route
app.get('/result', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'result.html'));
});

// API routes
app.use('/api', uploadRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

/**
 * Error Handling Middleware
 */

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    code: 'NOT_FOUND'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
    code: err.code || 'SERVER_ERROR'
  });
});

/**
 * Server Initialization
 */

// Ensure required directories exist
function ensureDirectories() {
  const directories = [
    path.join(__dirname, 'uploads'),
    path.join(__dirname, 'public'),
    path.join(__dirname, 'views')
  ];
  
  directories.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`Created directory: ${dir}`);
    }
  });
}

// Start server
function startServer() {
  try {
    // Ensure directories exist
    ensureDirectories();
    
    // Start listening
    const server = app.listen(PORT, HOST, () => {
      console.log('='.repeat(50));
      console.log('Document Classifier Server');
      console.log('='.repeat(50));
      console.log(`Server running at http://${HOST}:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Upload endpoint: http://${HOST}:${PORT}/api/upload`);
      console.log(`Health check: http://${HOST}:${PORT}/health`);
      console.log('='.repeat(50));
    });
    
    // Graceful shutdown handling
    const gracefulShutdown = (signal) => {
      console.log(`\n${signal} received. Starting graceful shutdown...`);
      
      server.close(() => {
        console.log('Server closed. Exiting process.');
        process.exit(0);
      });
      
      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };
    
    // Listen for termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    // Handle uncaught exceptions
    process.on('uncaughtException', (err) => {
      console.error('Uncaught Exception:', err);
      gracefulShutdown('UNCAUGHT_EXCEPTION');
    });
    
    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    });
    
    return server;
    
  } catch (error) {
    console.error('Failed to start server:', error);
    
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Please use a different port.`);
    }
    
    process.exit(1);
  }
}

// Start server if this file is run directly
if (require.main === module) {
  startServer();
}

// Export app and startServer for testing
module.exports = {
  app,
  startServer
};
