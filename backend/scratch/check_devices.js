const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '../database.sqlite'));

const devices = db.prepare('SELECT id, name, type FROM Device').all();
console.log(devices);
