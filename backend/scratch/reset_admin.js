const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = new Database(path.join(__dirname, '../database.sqlite'));

async function reset() {
  const hash = await bcrypt.hash('admin123', 10);
  db.prepare('UPDATE User SET passwordHash = ? WHERE email = ?').run(hash, 'admin@gmail.com');
  console.log('Password for admin@gmail.com reset to: admin123');
}

reset();
