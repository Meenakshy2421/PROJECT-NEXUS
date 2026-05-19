const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.resolve(__dirname, 'backend/database.sqlite');
const db = new Database(dbPath);
try {
  const accounts = db.prepare('SELECT * FROM TuyaAccount').all();
  console.log('Tuya Accounts:', JSON.stringify(accounts, null, 2));
  
  const devices = db.prepare('SELECT id, name, tuyaDeviceId FROM Device').all();
  console.log('Devices:', JSON.stringify(devices, null, 2));
} catch (e) {
  console.error('Error:', e.message);
}
