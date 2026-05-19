
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

const deviceId = '596258c4-c1a8-4f2d-8373-cb8c7640cc2e';
const hours = 24;
const startDate = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
const endDate = new Date().toISOString();

console.log('Querying from:', startDate, 'to:', endDate);

try {
    const history = db.prepare(`
      SELECT temperature, humidity, battery, timestamp
      FROM SensorHistory
      WHERE deviceId = ? AND timestamp BETWEEN ? AND ?
      ORDER BY timestamp ASC
    `).all(deviceId, startDate, endDate);

    console.log('History results (Count:', history.length, '):');
    console.log(JSON.stringify(history, null, 2));

    const stats = db.prepare(`
      SELECT 
        AVG(temperature) as avgTemp,
        MIN(temperature) as minTemp,
        MAX(temperature) as maxTemp
      FROM SensorHistory
      WHERE deviceId = ? AND timestamp >= ?
    `).get(deviceId, startDate);
    console.log('Stats results:', JSON.stringify(stats, null, 2));

} catch (e) {
    console.error('Error:', e.message);
} finally {
    db.close();
}
