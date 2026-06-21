const db = require('../config/db');

exports.getItems = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM items ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    console.error('Fetch items error:', error);
    res.status(500).json({ error: 'Failed to fetch items' });
  }
};

exports.getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT items.*, 
             users.name as seller_name, 
             users.email as seller_email, 
             users.phone as seller_phone 
      FROM items 
      LEFT JOIN users ON items.seller_id = users.id 
      WHERE items.id = $1
    `, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Fetch item error:', error);
    res.status(500).json({ error: 'Failed to fetch item' });
  }
};

exports.createItem = async (req, res) => {
  try {
    const { title, description, price, category } = req.body;
    const sellerId = req.user.id;

    if (!title || !price) {
      return res.status(400).json({ error: 'Title and price are required' });
    }

    // Extract file paths from req.files
    const imageUrls = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

    const result = await db.query(
      'INSERT INTO items (title, description, price, category, image_urls, seller_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [title, description, price, category || 'Other', JSON.stringify(imageUrls), sellerId]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ error: 'Failed to create item' });
  }
};
