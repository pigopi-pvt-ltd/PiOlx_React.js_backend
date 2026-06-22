const express = require('express');
const { createOrder, verifyPayment } = require('../controllers/paymentController');
const { z } = require('zod');
const validateSchema = require('../middleware/validate');
const auth = require('../middleware/auth');
const router = express.Router();

const createOrderSchema = z.object({
  itemId: z.string().or(z.number())
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
  itemId: z.string().or(z.number()),
  email: z.string().email().optional() // Make it optional as we will fetch it from DB
});

router.post('/create-order', auth, validateSchema(createOrderSchema), createOrder);
router.post('/verify-payment', auth, validateSchema(verifyPaymentSchema), verifyPayment);

module.exports = router;
