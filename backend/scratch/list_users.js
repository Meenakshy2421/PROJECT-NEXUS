const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '../database.sqlite'));
const users = db.prepare('SELECT email, role FROM User').all();
console.log(JSON.stringify(users, null, 2));
