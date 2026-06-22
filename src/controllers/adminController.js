const db = require('../config/db');

exports.getStats = async (req, res, next) => {
  try {
    const usersCount = await db.query('SELECT COUNT(*) FROM users');
    const itemsCount = await db.query('SELECT COUNT(*) FROM items');
    const ordersCount = await db.query('SELECT COUNT(*) FROM orders');
    const revenueResult = await db.query('SELECT SUM(amount) FROM orders WHERE status = $1', ['completed']);
    
    res.json({
      totalUsers: parseInt(usersCount.rows[0].count),
      totalItems: parseInt(itemsCount.rows[0].count),
      totalOrders: parseInt(ordersCount.rows[0].count),
      totalRevenue: revenueResult.rows[0].sum ? parseFloat(revenueResult.rows[0].sum) : 0,
    });
  } catch (error) {
    next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const users = await db.query('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC');
    res.json(users.rows);
  } catch (error) {
    next(error);
  }
};

exports.getItems = async (req, res, next) => {
  try {
    const items = await db.query(`
      SELECT 
        i.id, 
        i.title, 
        i.price, 
        i.status, 
        i.created_at,
        u.name as seller_name,
        u.email as seller_email
      FROM items i
      LEFT JOIN users u ON i.seller_id = u.id
      ORDER BY i.created_at DESC
    `);
    res.json(items.rows);
  } catch (error) {
    next(error);
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const orders = await db.query(`
      SELECT 
        o.id as order_id, 
        o.payment_id, 
        o.amount, 
        o.status, 
        o.created_at,
        u.name as buyer_name,
        u.email as buyer_email,
        i.title as item_title,
        i.price as item_price
      FROM orders o
      LEFT JOIN users u ON o.buyer_id = u.id
      LEFT JOIN items i ON o.item_id = i.id
      ORDER BY o.created_at DESC
    `);
    res.json(orders.rows);
  } catch (error) {
    next(error);
  }
};
