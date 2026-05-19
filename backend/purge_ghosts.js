const sqlite = require('better-sqlite3');
const db = new sqlite('database.sqlite');

const typesToPurge = ['sensor']; // We want to purge anything that isn't contact or motion
// But actually, let's just delete any device whose tuyaDeviceId starts with 'mock_'
// or any device that isn't dj or pir if we want to be strict.

db.transaction(() => {
  // Get IDs of devices to delete
  const devices = db.prepare("SELECT id FROM Device WHERE type NOT IN ('contact', 'motion', 'light', 'switch') OR tuyaDeviceId LIKE 'mock_%'").all();
  const deviceIds = devices.map(d => d.id);

  if (deviceIds.length === 0) {
    console.log('No ghost devices found.');
    return;
  }

  const placeholders = deviceIds.map(() => '?').join(',');

  console.log(`Purging ${deviceIds.length} devices and their related data...`);

  db.prepare(`DELETE FROM SensorHistory WHERE deviceId IN (${placeholders})`).run(...deviceIds);
  db.prepare(`DELETE FROM Automation WHERE triggerDeviceId IN (${placeholders}) OR actionDeviceId IN (${placeholders})`).run(...deviceIds, ...deviceIds);
  db.prepare(`DELETE FROM UserDeviceAccess WHERE deviceId IN (${placeholders})`).run(...deviceIds);
  db.prepare(`DELETE FROM Schedule WHERE deviceId IN (${placeholders})`).run(...deviceIds);
  db.prepare(`DELETE FROM AuditLog WHERE deviceId IN (${placeholders})`).run(...deviceIds);
  db.prepare(`DELETE FROM Device WHERE id IN (${placeholders})`).run(...deviceIds);

  console.log('Purge successful.');
})();
