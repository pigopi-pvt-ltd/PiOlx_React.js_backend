const db = require('../config/db');
const { sendNewProductNotification } = require('../utils/mailer');

exports.getItems = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50); // Cap limit at 50 to prevent DoS
    const offset = (page - 1) * limit;

    const { search, category, status, minPrice, maxPrice } = req.query;

    let query = 'SELECT * FROM items WHERE 1=1';
    let params = [];
    let paramCount = 1;

    if (search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    if (category && category !== 'all') {
      query += ` AND category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (status && status !== 'all') {
      if (status === 'sold') {
        query += ` AND status = 'sold'`;
      } else if (status === 'available') {
        query += ` AND status != 'sold'`;
      }
    }

    if (minPrice && !isNaN(parseInt(minPrice))) {
      query += ` AND price >= $${paramCount}`;
      params.push(parseInt(minPrice));
      paramCount++;
    }

    if (maxPrice && !isNaN(parseInt(maxPrice))) {
      query += ` AND price <= $${paramCount}`;
      params.push(parseInt(maxPrice));
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

exports.getItemById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT items.*, 
             users.name as seller_name
      FROM items 
      LEFT JOIN users ON items.seller_id = users.id 
      WHERE items.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

exports.createItem = async (req, res, next) => {
  try {
    const { title, description, price, category } = req.body;
    const sellerId = req.user.id;

    const imageUrls = req.files ? req.files.map(file => file.path) : [];

    const result = await db.query(
      'INSERT INTO items (title, description, price, category, image_urls, seller_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [title, description, price, category || 'Other', JSON.stringify(imageUrls), sellerId]
    );

    // Fetch all users' emails to notify them
    const usersResult = await db.query('SELECT email FROM users WHERE id != $1', [sellerId]);
    const emails = usersResult.rows.map(user => user.email);

    if (emails.length > 0) {
      // Send asynchronously so it doesn't block the response
      sendNewProductNotification(emails, result.rows[0]).catch(err => console.error("Notification Error:", err));
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

exports.getItemContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT users.email as seller_email, users.phone as seller_phone
      FROM items 
      JOIN users ON items.seller_id = users.id 
      WHERE items.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};
