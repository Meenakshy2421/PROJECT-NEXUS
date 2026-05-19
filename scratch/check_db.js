
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

try {
    const count = db.prepare('SELECT COUNT(*) as count FROM SensorHistory').get();
    console.log('SensorHistory count:', count.count);

    const latest = db.prepare('SELECT * FROM SensorHistory ORDER BY timestamp DESC LIMIT 5').all();
    console.log('Latest 5 entries:', JSON.stringify(latest, null, 2));

    const devices = db.prepare('SELECT id, name, type FROM Device').all();
    console.log('Devices:', JSON.stringify(devices, null, 2));
} catch (e) {
    console.error('Error:', e.message);
} finally {
    db.close();
}
