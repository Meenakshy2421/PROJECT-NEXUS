
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

try {
    const historyCount = db.prepare('SELECT COUNT(*) as count FROM SensorHistory').get();
    console.log('SensorHistory Count:', historyCount.count);

    if (historyCount.count > 0) {
        const latest = db.prepare('SELECT * FROM SensorHistory ORDER BY timestamp DESC LIMIT 10').all();
        console.log('Latest 10 history entries:', JSON.stringify(latest, null, 2));
    }

    const devices = db.prepare("SELECT id, name, type FROM Device WHERE type IN ('sensor', 'temp_humid', 'wsdcg', 'light')").all();
    console.log('Relevant Devices:', JSON.stringify(devices, null, 2));

} catch (e) {
    console.error('Error:', e.message);
} finally {
    db.close();
}
