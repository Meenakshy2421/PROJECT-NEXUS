const Database = require('./backend/node_modules/better-sqlite3');
const db = new Database('./backend/database.sqlite');
const admin = db.prepare("SELECT passwordHash FROM User WHERE email = 'admin@gmail.com'").get();
if (admin) {
  db.prepare("UPDATE User SET passwordHash = ? WHERE email = 'meenakshy2421@gmail.com'").run(admin.passwordHash);
  console.log("Updated Meenakshy's password to match admin (admin123)");
} else {
  console.log("Admin user not found, could not copy password hash.");
}
db.close();
