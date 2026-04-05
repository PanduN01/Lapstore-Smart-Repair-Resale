const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const cookieParser = require('cookie-parser');
const http = require('http');
const os = require('os');
const { initSocket } = require('./services/socketService');
const { errorHandler, notFound } = require('./middleware/errorHandler');

dotenv.config();

const app = express();
const server = http.createServer(app);

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize.sanitize(req.body, { replaceWith: '_' });
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again after 15 minutes.' }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this IP, please try again later.' }
});

app.use('/api/v1/auth', authLimiter);
app.use('/api/users/forgot-password', authLimiter); // Rate limit forgot password
app.use('/api/v1/', apiLimiter);

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const laptopRoutes = require('./routes/laptopRoutes');
const repairRoutes = require('./routes/repairRoutes');
const orderRoutes = require('./routes/orderRoutes');
const sellRequestRoutes = require('./routes/sellRequestRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const repairPaymentRoutes = require('./routes/repairPaymentRoutes');
const repairBookingRoutes = require('./routes/repairBookingRoutes');
const inboxRoutes = require('./routes/inboxRoutes');
const repairWorkflowRoutes = require('./routes/repairWorkflowRoutes');
const marketplaceRoutes = require('./routes/marketplaceRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const offerRoutes = require('./routes/offerRoutes');
const walletRoutes = require('./routes/walletRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/users', userRoutes); // Backward compatibility
app.use('/api/v1/laptops', laptopRoutes);
app.use('/api/v1/repairs', repairRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1', sellRequestRoutes);
app.use('/api/v1/payment', paymentRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/repair', repairPaymentRoutes);
app.use('/api/v1/repair-booking', repairBookingRoutes);
app.use('/api/v1/user', inboxRoutes);
app.use('/api/v1/repair-workflow', repairWorkflowRoutes);
app.use('/api/v1/marketplace', marketplaceRoutes);
app.use('/api/v1/marketplace', inquiryRoutes);
app.use('/api/v1/marketplace', offerRoutes);
app.use('/api/v1', walletRoutes);
app.use('/api/v1/reviews', reviewRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('🚀 Backend is running!');
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API v1 health check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK',
    message: 'API v1 is running',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// 404 handler - must be after all routes
app.use(notFound);

// Error handler - must be last
app.use(errorHandler);

// Connect to MongoDB first, then start server
const startServer = async () => {
  const PORT = process.env.PORT || 5000;

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`🌐 http://localhost:${PORT}`);
  });

  try {
    const startMs = Date.now();
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000,
      socketTimeoutMS: 20000,
      maxPoolSize: 5,
      minPoolSize: 1,
      family: 4,
      directConnection: true,
      autoIndex: process.env.NODE_ENV !== 'production'
    });
    console.log(`✅ MongoDB connected (${Date.now() - startMs}ms)`);
    initSocket(server);
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  }
};

startServer();

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}
