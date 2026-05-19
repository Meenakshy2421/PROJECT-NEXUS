const Database = require('better-sqlite3');
const db = new Database('database.sqlite');
const crypto = require('crypto');

const userId = '1f6b2574-7da3-4106-ad82-6952df1f0556';
const homeId = '42fdb38d-0bea-4422-806b-93556078fd56';
const deviceId = 'd7e951f15a96e67202fadu';
const name = 'Terperature and Humdity';
const deviceType = 'sensor';

try {
  db.transaction(() => {
    const localId = crypto.randomUUID();
    db.prepare(`
      INSERT INTO Device (id, tuyaDeviceId, name, displayName, type, userId, homeId, isOnline, currentState, capabilities, lastSeen)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', '{}', datetime('now'))
    `).run(localId, deviceId, name, name, deviceType, userId, homeId, 1);

    db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId, canControl) VALUES (?, ?, ?, 1)')
      .run(crypto.randomUUID(), userId, localId);
  })();
  console.log('Success');
} catch (err) {
  console.error('Error:', err.message);
}
