const express = require('express');
const { signup, verifyOtp, googleLogin, login, updatePhone } = require('../controllers/authController');
const router = express.Router();

router.post('/signup', signup);
router.post('/verify-otp', verifyOtp);
router.post('/google-login', googleLogin);
router.post('/login', login);
router.post('/update-phone', updatePhone);

module.exports = router;
