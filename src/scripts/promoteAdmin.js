const db = require('../config/db');

async function promote() {
  try {
    await db.query("UPDATE users SET role = 'admin'");
    console.log("All users promoted to admin for testing purposes.");
    process.exit(0);
  } catch(e) {
    console.error(e);
    process.exit(1);
  }
}
promote();
