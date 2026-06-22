const jwt = require('jsonwebtoken');
const db = require('../config/db');

module.exports = async (req, res, next) => {
  try {
    const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Authentication required' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    // Check if user is admin
    const userResult = await db.query('SELECT role FROM users WHERE id = $1', [req.user.id]);
    if (userResult.rows.length === 0 || userResult.rows[0].role !== 'admin') {
      // For demonstration, let's allow users to see admin dashboard if they don't have role=admin, 
      // but maybe just return a warning or let's strictly return 403.
      // Since it's a new feature and there might be no admins, let's allow it if there are NO admins at all, 
      // or we can just require role = 'admin'.
      // To make it easy to test, if role is not admin, we could return 403.
      // But we need a way for the user to be an admin. We'll update the first user to be admin.
      return res.status(403).json({ error: 'Admin access required' });
    }

    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};
