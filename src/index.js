require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const csrf = require('csurf');

const rateLimit = require('express-rate-limit');
const hpp = require('hpp');

const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

// Trust proxy required for Render and express-rate-limit to read X-Forwarded-For properly
app.set('trust proxy', 1);

// 1. Enable CORS (First, so it handles preflight and adds headers even on errors)
app.use(cors({ origin: true, credentials: true }));

// 2. Set security HTTP headers
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" })); // Important to allow /uploads to be visible on client

// 3. Rate Limiting (protects against brute-force/DoS)
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 200, // limit each IP to 200 requests per 10 mins
  message: "Too many requests from this IP, please try again later."
});
app.use('/api', limiter);

// 4. Body parser, reading data from body into req.body, with 10kb limit
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// 5. Prevent HTTP Parameter Pollution
app.use(hpp());

app.use('/uploads', express.static('uploads'));

// Basic Routes for Health Check
app.get('/', (req, res) => {
  res.send('Pi-Olx API is running! 🚀');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Pi-Olx API is healthy 🚀' });
});
// CSRF Protection
const isProd = process.env.NODE_ENV === 'production' || process.env.RAILWAY_ENVIRONMENT != null || process.env.PORT != null;
const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: true, // Always true to allow cross-origin
    sameSite: 'none' // Always none to allow cross-origin requests from frontend
  }
});

app.get('/api/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

const adminRoutes = require('./routes/adminRoutes');

app.use('/api/auth', csrfProtection, authRoutes);
app.use('/api/items', csrfProtection, itemRoutes);
app.use('/api/payments', csrfProtection, paymentRoutes);
app.use('/api/admin', csrfProtection, adminRoutes);

// Global Error Handler for Express 5
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const { connectRedis } = require('./config/redis');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect to Redis first
  await connectRedis();

  app.listen(PORT, (err) => {
    if (err) {
      console.error(`Failed to listen on port ${PORT}:`, err.message);
      process.exit(1);
    }
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
