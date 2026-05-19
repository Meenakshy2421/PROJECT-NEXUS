
const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, '../backend/database.sqlite');
const db = new Database(dbPath);

const accounts = db.prepare('SELECT userId, accessId, accessSecret FROM TuyaAccount').all();
console.log(JSON.stringify(accounts, null, 2));
