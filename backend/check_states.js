const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new Database(dbPath);

const devices = db.prepare("SELECT id, name, type, currentState FROM Device").all();
console.log(JSON.stringify(devices, null, 2));

db.close();
