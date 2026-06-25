const express = require('express');
const { signup, verifyOtp, googleLogin, login, updatePhone, updateProfile, forgotPassword, resetPassword } = require('../controllers/authController');
const { z } = require('zod');
const validateSchema = require('../middleware/validate');
const auth = require('../middleware/auth');
const router = express.Router();

const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().min(10),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6)
});

const googleLoginSchema = z.object({
  token: z.string()
});

const updatePhoneSchema = z.object({
  phone: z.string().min(10)
});

const updateProfileSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional()
});

const forgotPasswordSchema = z.object({
  email: z.string().email()
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  newPassword: z.string().min(6)
});

router.post('/signup', validateSchema(signupSchema), signup);
router.post('/verify-otp', validateSchema(verifyOtpSchema), verifyOtp);
router.post('/google-login', validateSchema(googleLoginSchema), googleLogin);
router.post('/login', validateSchema(loginSchema), login);
router.post('/update-phone', auth, validateSchema(updatePhoneSchema), updatePhone);
router.post('/update-profile', auth, validateSchema(updateProfileSchema), updateProfile);
router.post('/forgot-password', validateSchema(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateSchema(resetPasswordSchema), resetPassword);

module.exports = router;
