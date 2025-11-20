const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('rate-limit');
const { Server } = require('socket.io');
const http = require('http');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const scamRoutes = require('./routes/scam');
const aiRoutes = require('./routes/ai');
const emergencyRoutes = require('./routes/emergency');
const financialRoutes = require('./routes/financial');
const deviceRoutes = require('./routes/device');

// Import middleware
const authMiddleware = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const { startScamMonitoring } = require('./services/scamMonitor');
const { initializeAI } = require('./services/aiService');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'CyberRaksha API',
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/scams', scamRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/emergency', authMiddleware, emergencyRoutes);
app.use('/api/financial', authMiddleware, financialRoutes);
app.use('/api/device', authMiddleware, deviceRoutes);

// Socket.IO for real-time features
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join user to their personal room
  socket.on('join-user-room', (userId) => {
    socket.join(`user-${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  // Handle real-time scam alerts
  socket.on('send-scam-alert', (data) => {
    io.to(`user-${data.userId}`).emit('scam-alert', data);
  });

  // Handle emergency alerts
  socket.on('emergency-alert', (data) => {
    io.to('emergency-contacts').emit('emergency-alert', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Error handling middleware
app.use(errorHandler);

// Initialize AI services and start background processes
async function initializeServices() {
  try {
    await initializeAI();
    startScamMonitoring();
    console.log('All services initialized successfully');
  } catch (error) {
    console.error('Failed to initialize services:', error);
  }
}

initializeServices();

// Start server
server.listen(PORT, () => {
  console.log(`🚀 CyberRaksha Backend Server running on port ${PORT}`);
  console.log(`📱 API Documentation: http://localhost:${PORT}/api/docs`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
  });
});

module.exports = { app, server, io };