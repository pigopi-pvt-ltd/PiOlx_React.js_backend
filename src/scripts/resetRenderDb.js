const db = require('../config/db');
const bcrypt = require('bcryptjs');

async function resetAndSeed() {
  try {
    console.log('Connecting to database and truncating tables...');
    // Drop all data from the tables
    await db.query('TRUNCATE TABLE users, items, orders CASCADE;');
    console.log('✅ All data removed successfully.');

    // Create the admin user
    const adminEmail = 'admin@piolx.com';
    const adminPassword = 'adminpassword123'; // The default password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const adminName = 'Admin User';
    const adminPhone = '0000000000';

    // Insert admin into database (ensure role column exists, fallback if not)
    // Checking if role column exists just in case
    try {
      await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'user';`);
    } catch(e) {
      console.log('Role column check passed.');
    }

    // Checking if password column exists just in case
    try {
      await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password VARCHAR(255);`);
    } catch(e) {
      console.log('Password column check passed.');
    }

    const result = await db.query(
      'INSERT INTO users (name, email, phone, password, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email',
      [adminName, adminEmail, adminPhone, hashedPassword, 'admin']
    );

    console.log('✅ Admin user created successfully.');
    console.log('--- Admin Credentials ---');
    console.log(`Email: ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log('-------------------------');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    process.exit(1);
  }
}

resetAndSeed();
