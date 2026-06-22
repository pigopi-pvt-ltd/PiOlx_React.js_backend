const db = require('../config/db');

async function migrate() {
  try {
    console.log('Starting migration...');
    // Add role to users
    await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'user';`);
    console.log('Added role column to users.');

    // Create orders table
    await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
        buyer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        payment_id VARCHAR(255),
        amount NUMERIC(10, 2) NOT NULL,
        status VARCHAR(50) DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Created orders table.');

    // Optionally set a default admin user.
    // If the user hasn't created any user, this will just fail quietly or affect nothing.
    // We will let the user change the role in the DB themselves if they want, or we can create an admin endpoint.
    
    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
