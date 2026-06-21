require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');

const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

// 1. Enable CORS (First, so it handles preflight and adds headers even on errors)
app.use(cors());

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
// (This MUST come before xss and hpp so req.body exists)
app.use(express.json({ limit: '10kb' }));

// 5. Prevent XSS attacks (sanitizes body, query, and params)
app.use(xss());

// 6. Prevent HTTP Parameter Pollution
app.use(hpp());

app.use('/uploads', express.static('uploads'));

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/payments', paymentRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, (err) => {
  if (err) {
    console.error(`Failed to listen on port ${PORT}:`, err.message);
    process.exit(1);
  }
  console.log(`Server running on port ${PORT}`);
});
