const { Pool } = require('pg');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Please paste your External Database URL from Render: ', async (dbUrl) => {
  if (!dbUrl) {
    console.error('Database URL is required!');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: dbUrl.trim(),
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('Connecting to Render database...');
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20),
        address TEXT,
        password TEXT,
        role VARCHAR(50) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Users table created or already exists.');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS items (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        price NUMERIC(10, 2) NOT NULL,
        category VARCHAR(100),
        image_urls JSONB,
        status VARCHAR(50) DEFAULT 'available',
        seller_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Items table created or already exists.');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        buyer_id INTEGER REFERENCES users(id),
        item_id INTEGER REFERENCES items(id),
        amount NUMERIC(10, 2) NOT NULL,
        payment_id VARCHAR(255),
        status VARCHAR(50) DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Orders table created or already exists.');

    console.log('🎉 Database initialization complete! Your Render DB is ready.');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
  } finally {
    await pool.end();
    rl.close();
  }
});
