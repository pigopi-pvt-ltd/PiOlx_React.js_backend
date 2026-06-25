const db = require('../config/db');
const { sendOTP } = require('../utils/mailer');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcryptjs');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const { redisClient } = require('../config/redis');

exports.signup = async (req, res, next) => {
  try {
    const { name, email, phone, address, pincode, city, state, password } = req.body;

    // Check if user exists
    const userCheck = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const data = { name, email, phone, address, pincode, city, state, password };

    // Store in Redis with 10 min expiration (600 seconds)
    await redisClient.setEx(`otp:${email}`, 600, JSON.stringify({ otp, data }));

    await sendOTP(email, otp);
    res.json({ message: 'OTP sent to email' });
  } catch (error) {
    next(error);
  }
};

exports.verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    // Get from Redis
    const recordStr = await redisClient.get(`otp:${email}`);
    if (!recordStr) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }
    const record = JSON.parse(recordStr);

    if (record.otp !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const { name, phone, address, pincode, city, state, password } = record.data;

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.query(
      'INSERT INTO users (name, email, phone, address, pincode, city, state, password) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, name, email, phone, role, address, city, state, pincode',
      [name, email, phone, address, pincode, city, state, hashedPassword]
    );

    // Delete OTP from Redis
    await redisClient.del(`otp:${email}`);

    const token = jwt.sign({ id: result.rows[0].id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    });
    res.json({ user: { id: result.rows[0].id, name: result.rows[0].name, email: result.rows[0].email, phone: result.rows[0].phone, role: result.rows[0].role, address: result.rows[0].address, city: result.rows[0].city, state: result.rows[0].state, pincode: result.rows[0].pincode }, token });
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
    res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, address: user.address, city: user.city, state: user.state, pincode: user.pincode }, token });
  } catch (error) {
    next(error);
  }
};

exports.updatePhone = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const userId = req.user.id;
    await db.query('UPDATE users SET phone = $1 WHERE id = $2', [phone, userId]);

    const result = await db.query('SELECT id, name, email, phone, role, address, city, state, pincode FROM users WHERE id = $1', [userId]);
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address, city, state, pincode } = req.body;
    const userId = req.user.id;
    await db.query(
      'UPDATE users SET name = $1, phone = $2, address = $3, city = $4, state = $5, pincode = $6 WHERE id = $7',
      [name, phone, address, city, state, pincode, userId]
    );

    const result = await db.query('SELECT id, name, email, phone, role, address, city, state, pincode FROM users WHERE id = $1', [userId]);
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const userCheck = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(400).json({ error: 'User not found' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store in Redis with 10 min expiration
    await redisClient.setEx(`otp:reset:${email}`, 600, JSON.stringify({ otp }));

    await sendOTP(email, otp);
    res.json({ message: 'OTP sent to email for password reset' });
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    const recordStr = await redisClient.get(`otp:reset:${email}`);
    if (!recordStr) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }
    const record = JSON.parse(recordStr);

    if (record.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = $1 WHERE email = $2', [hashedPassword, email]);

    await redisClient.del(`otp:reset:${email}`);
    res.json({ message: 'Password reset successful' });
  } catch (error) {
    next(error);
  }
};
