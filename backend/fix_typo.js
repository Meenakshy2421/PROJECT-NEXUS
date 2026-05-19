
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

try {
    const result = db.prepare('UPDATE Device SET name = ?, displayName = ? WHERE name = ?')
        .run('Temperature and Humidity', 'Temperature and Humidity', 'Terperature and Humdity');
    console.log('Database update result:', result);
    
    // Also fix any history entries that might have the wrong deviceId if there are duplicates (unlikely)
    // But let's just make sure the name is right.
} catch (e) {
    console.error('Error:', e.message);
} finally {
    db.close();
}
