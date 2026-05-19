
const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, '../backend/database.sqlite');
const db = new Database(dbPath);

const deviceIds = [
    '1d7ae926-b317-4782-8831-88d8a6533462', // Terperature and Humdity
    '610b024d-0144-4b30-b996-5fdaf0e893a7'  // Human motion sensors
];

for (const deviceId of deviceIds) {
    const device = db.prepare('SELECT name FROM Device WHERE id = ?').get(deviceId);
    if (device) {
        console.log(`Deleting ${device.name}...`);
        db.transaction(() => {
            db.prepare('DELETE FROM SensorHistory WHERE deviceId = ?').run(deviceId);
            db.prepare('DELETE FROM AuditLog WHERE deviceId = ?').run(deviceId);
            db.prepare('DELETE FROM UserDeviceAccess WHERE deviceId = ?').run(deviceId);
            db.prepare('DELETE FROM Automation WHERE triggerDeviceId = ? OR actionDeviceId = ?').run(deviceId, deviceId);
            db.prepare('DELETE FROM Schedule WHERE deviceId = ?').run(deviceId);
            db.prepare('DELETE FROM Device WHERE id = ?').run(deviceId);
        })();
        console.log(`Successfully deleted ${device.name}.`);
    } else {
        console.log(`Device ID ${deviceId} not found.`);
    }
}
