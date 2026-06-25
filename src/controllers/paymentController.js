const Razorpay = require('razorpay');
const crypto = require('crypto');
const { sendReceipt, sendProductSoldNotification } = require('../utils/mailer');
const db = require('../config/db');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.createOrder = async (req, res, next) => {
  try {
    const { itemId } = req.body;
    const itemResult = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
    if (itemResult.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    
    const item = itemResult.rows[0];
    
    if (item.status === 'sold') {
      return res.status(400).json({ error: 'Item is already sold' });
    }
    
    const amount = item.price * 100; // Razorpay expects amount in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_order_${itemId}`,
      notes: { itemId: itemId.toString() },
    };

    // If key ID and Secret are exactly the same or missing, it will fail in Razorpay. So we mock it.
    if (process.env.NODE_ENV !== 'production' && (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)) {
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
    next(error);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, itemId } = req.body;

    const sign = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest('hex');

    const isMock = process.env.NODE_ENV !== 'production' && razorpay_order_id.startsWith('mock_order_');
    const isValidSignature = razorpay_signature === expectedSign;

    if (!isMock && !isValidSignature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    // Verify order itemId matches payload itemId to prevent IDOR
    if (!isMock) {
      const order = await razorpay.orders.fetch(razorpay_order_id);
      if (!order.notes || order.notes.itemId !== itemId.toString()) {
        return res.status(400).json({ error: 'Order details mismatch' });
      }
    }

    // Retrieve user email securely from DB instead of relying on client
    const userResult = await db.query('SELECT email FROM users WHERE id = $1', [req.user.id]);
    if (userResult.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const userEmail = userResult.rows[0].email;

    // Check if item is already sold before updating
    const checkItem = await db.query('SELECT status FROM items WHERE id = $1', [itemId]);
    if (checkItem.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    if (checkItem.rows[0].status === 'sold') {
      return res.status(400).json({ error: 'Item already marked as sold' });
    }

    // Payment successful
    await db.query("UPDATE items SET status = 'sold' WHERE id = $1", [itemId]);
    
    // Insert into orders table
    const itemResult = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
    if (itemResult.rows.length > 0) {
      const item = itemResult.rows[0];
      await db.query(
        'INSERT INTO orders (item_id, buyer_id, payment_id, amount) VALUES ($1, $2, $3, $4)',
        [itemId, req.user.id, razorpay_payment_id || 'mock_payment', item.price]
      );
      await sendReceipt(userEmail, item, razorpay_payment_id);

      // Notify admins
      const adminsResult = await db.query("SELECT email FROM users WHERE role = 'admin'");
      const adminEmails = adminsResult.rows.map(admin => admin.email);
      if (adminEmails.length > 0) {
        sendProductSoldNotification(adminEmails, item).catch(err => console.error("Notification Error:", err));
      }
    }
    
    res.json({ message: 'Payment verified successfully' });
  } catch (error) {
    next(error);
  }
};
