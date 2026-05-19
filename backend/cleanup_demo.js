const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Delete dependent records first
db.prepare("DELETE FROM SensorHistory WHERE deviceId IN (SELECT id FROM Device WHERE tuyaDeviceId LIKE 'tuya_s%')").run();
db.prepare("DELETE FROM Automation WHERE triggerDeviceId IN (SELECT id FROM Device WHERE tuyaDeviceId LIKE 'tuya_s%') OR actionDeviceId IN (SELECT id FROM Device WHERE tuyaDeviceId LIKE 'tuya_s%')").run();

const result = db.prepare("DELETE FROM Device WHERE tuyaDeviceId LIKE 'tuya_s%'").run();
console.log(`Deleted ${result.changes} demo devices.`);

db.close();

db.close();
