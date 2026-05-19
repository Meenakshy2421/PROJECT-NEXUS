const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '../database.sqlite'));

try {
  // 1. Unsuspend meenakshy and change role to HOME_ADMIN
  db.prepare(`UPDATE User SET role = 'HOME_ADMIN', expiresAt = NULL WHERE email LIKE '%meenakshy%'`).run();
  
  // 2. Ensure admin@gmail.com is SUPER_ADMIN
  db.prepare(`UPDATE User SET role = 'SUPER_ADMIN', expiresAt = NULL WHERE email = 'admin@gmail.com'`).run();
  
  // 3. Make sure no other unexpected super admins exist, except admin@gmail.com
  db.prepare(`UPDATE User SET role = 'HOME_ADMIN' WHERE role = 'SUPER_ADMIN' AND email != 'admin@gmail.com'`).run();

  console.log('Database updated successfully:');
  const users = db.prepare(`SELECT email, role, expiresAt FROM User WHERE email LIKE '%meenakshy%' OR email = 'admin@gmail.com'`).all();
  console.log(users);
} catch (error) {
  console.error('Error updating DB:', error);
}
