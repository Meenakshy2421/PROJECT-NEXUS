const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '../database.sqlite'));

const logs = db.prepare('SELECT a.*, d.homeId as deviceHomeId, u.homeId as userHomeId FROM AuditLog a LEFT JOIN Device d ON a.deviceId = d.id LEFT JOIN User u ON a.userId = u.id').all();
console.log(logs);
