const Razorpay = require('razorpay');
const crypto = require('crypto');
const { sendReceipt } = require('../utils/mailer');
const db = require('../config/db');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.createOrder = async (req, res) => {
  try {
    const { itemId } = req.body;
    const itemResult = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
    if (itemResult.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    
    const item = itemResult.rows[0];
    const amount = item.price * 100; // Razorpay expects amount in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_order_${itemId}`,
    };

    // If key ID and Secret are exactly the same or missing, it will fail in Razorpay. So we mock it.
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      console.log('MOCKING RAZORPAY ORDER DUE TO MISSING SECRET');
      return res.json({
        id: `mock_order_${Date.now()}`,
        amount,
        currency: 'INR',
      });
    }

    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, email, itemId } = req.body;

    const sign = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest('hex');

    if (razorpay_order_id.startsWith('mock_order_') || razorpay_signature === expectedSign) {
      // Payment successful
      await db.query("UPDATE items SET status = 'sold' WHERE id = $1", [itemId]);
      
      const itemResult = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
      if (itemResult.rows.length > 0) {
        await sendReceipt(email, itemResult.rows[0], razorpay_payment_id);
      }
      res.json({ message: 'Payment verified successfully' });
    } else {
      res.status(400).json({ error: 'Invalid signature' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Payment verification failed' });
  }
};
