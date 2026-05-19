const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'backend', 'database.sqlite');
const db = new Database(dbPath);

try {
    const users = db.prepare('SELECT id, name, email, role FROM User').all();
    console.log(JSON.stringify(users, null, 2));
} catch (error) {
    console.error('Error reading database:', error);
} finally {
    db.close();
}
