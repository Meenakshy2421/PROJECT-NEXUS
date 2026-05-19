
const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, '../backend/database.sqlite');
const db = new Database(dbPath);

const devices = db.prepare("SELECT id, name, tuyaDeviceId FROM Device").all();
console.log(JSON.stringify(devices, null, 2));
