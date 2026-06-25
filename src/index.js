require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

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
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'", "https://checkout.razorpay.com"],
      "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      "font-src": ["'self'", "https://fonts.gstatic.com"],
      "img-src": ["'self'", "data:", "https://res.cloudinary.com"],
      "connect-src": ["'self'", "https://api.razorpay.com"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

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

// Data sanitization against XSS
// Note: xss-clean is incompatible with Express 5.x (req.query is a getter). 
// Rely on Zod validation and React's built-in XSS protection instead.
// app.use(xss());

// 5. Prevent HTTP Parameter Pollution
app.use(hpp());




// Basic Routes for Health Check
app.get('/', (req, res) => {
  res.send('Pi-Olx API is running! 🚀');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Pi-Olx API is healthy 🚀' });
});
const adminRoutes = require('./routes/adminRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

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
