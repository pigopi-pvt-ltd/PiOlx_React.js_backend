const db = require('../config/db');
const { sendOTP } = require('../utils/mailer');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcryptjs');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
// In-memory OTP store (Fallback since Redis is removed)
const otpStore = new Map();

exports.signup = async (req, res, next) => {
  try {
    const { name, email, phone, address, password } = req.body;

    // Check if user exists
    const userCheck = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpData = JSON.stringify({ otp, data: { name, email, phone, address, password } });

    // Store in memory with an expiration of 10 minutes (600 seconds)
    otpStore.set(email, {
      otp,
      data: { name, email, phone, address, password },
      expiresAt: Date.now() + 600 * 1000
    });

    await sendOTP(email, otp);
    res.json({ message: 'OTP sent to email' });
  } catch (error) {
    next(error);
  }
};

exports.verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    // Get from in-memory store
    const record = otpStore.get(email);
    
    if (!record || Date.now() > record.expiresAt) {
      if (record) otpStore.delete(email); // clean up expired
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const { name, phone, address, password } = record.data;

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.query(
      'INSERT INTO users (name, email, phone, address, password) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, phone, role',
      [name, email, phone, address, hashedPassword]
    );

    // Delete OTP from memory store
    otpStore.delete(email);

    const token = jwt.sign({ id: result.rows[0].id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    });
    res.json({ user: result.rows[0], token });
  } catch (error) {
    next(error);
  }
};

exports.googleLogin = async (req, res, next) => {
  try {
    const { token } = req.body;
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { email, name } = payload;

    let user = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) {
      // Create user if not exists
      const result = await db.query(
        'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING id, name, email, phone, role',
        [name, email]
      );
      user = result;
    }

    const jwtToken = jwt.sign({ id: user.rows[0].id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', jwtToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    res.json({ user: user.rows[0], token: jwtToken });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    if (!user.password) {
      return res.status(400).json({ error: 'Please login with Google' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }, token });
  } catch (error) {
    next(error);
  }
};

exports.updatePhone = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const userId = req.user.id;
    await db.query('UPDATE users SET phone = $1 WHERE id = $2', [phone, userId]);

    const result = await db.query('SELECT id, name, email, phone, role FROM users WHERE id = $1', [userId]);
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};
