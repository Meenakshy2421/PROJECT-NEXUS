const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new Database(dbPath);

const userId = '1f6b2574-7da3-4106-ad82-6952df1f0556'; // Meenakshy
const homeId = db.prepare('SELECT homeId FROM User WHERE id = ?').get(userId).homeId;

const sensors = [
  { id: 's1', name: 'Front Door', type: 'contact', state: { contact_state: true } },
  { id: 's2', name: 'Back Door', type: 'contact', state: { contact_state: false } },
  { id: 's3', name: 'Living Room Motion', type: 'motion', state: { pir: 'none' } },
  { id: 's4', name: 'Hallway Motion', type: 'motion', state: { pir: 'pir' } },
  { id: 's5', name: 'Living Room Environment', type: 'sensor', state: { va_temperature: 24, va_humidity: 55 } },
  { id: 's6', name: 'Nursery Environment', type: 'sensor', state: { va_temperature: 22, va_humidity: 48 } },
];

function seedSensors() {
  for (const s of sensors) {
    db.prepare(`
      INSERT OR REPLACE INTO Device (id, tuyaDeviceId, name, type, roomId, userId, homeId, isOnline, currentState, lastSeen)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      `tuya_${s.id}`,
      s.name,
      s.type,
      null,
      userId,
      homeId,
      1,
      JSON.stringify(s.state),
      new Date().toISOString()
    );
  }
  console.log('Sensors seeded.');
}

function seedHistory() {
  const deviceIds = db.prepare("SELECT id FROM Device WHERE type IN ('sensor', 'motion', 'contact')").all();
  
  for (const { id } of deviceIds) {
    // Seed 7 days of history
    for (let i = 0; i < 50; i++) {
        const timestamp = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString();
        let value;
        const device = db.prepare('SELECT name, type FROM Device WHERE id = ?').get(id);
        
        if (device.type === 'sensor') {
            value = Math.floor(20 + Math.random() * 10); // 20-30 deg
        } else if (device.type === 'motion') {
            value = Math.random() > 0.5 ? 'pir' : 'none';
        } else {
            value = Math.random() > 0.5 ? 'open' : 'closed';
        }

        db.prepare('INSERT INTO SensorHistory (id, deviceId, value, timestamp) VALUES (?, ?, ?, ?)')
          .run(crypto.randomUUID(), id, String(value), timestamp);
    }
  }
  console.log('History seeded.');
}

seedSensors();
seedHistory();
db.close();
