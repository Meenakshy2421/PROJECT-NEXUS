
const Database = require('better-sqlite3');
const crypto = require('crypto');
const db = new Database('database.sqlite');

const deviceId = '596258c4-c1a8-4f2d-8373-cb8c7640cc2e';

// Add 10 points for the last 5 hours
for (let i = 0; i < 10; i++) {
    const time = new Date(Date.now() - (i * 30 * 60 * 1000)); // every 30 mins
    const temp = 20 + Math.random() * 5;
    const hum = 40 + Math.random() * 10;
    
    db.prepare(`
      INSERT INTO SensorHistory (id, deviceId, temperature, humidity, battery, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), deviceId, temp, hum, 85, time.toISOString());
}

console.log('Added 10 mock data points for device:', deviceId);
db.close();
