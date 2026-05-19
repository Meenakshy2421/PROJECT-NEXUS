const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '../database.sqlite'));

const user = db.prepare(`SELECT id, homeId, email FROM User WHERE email LIKE '%meenakshy%'`).get();
console.log('User:', user);

const logsToday = db.prepare(`
      SELECT COUNT(DISTINCT a.id) as count FROM AuditLog a 
      LEFT JOIN Device d ON a.deviceId = d.id 
      LEFT JOIN User u ON a.userId = u.id
      WHERE DATE(a.timestamp) = DATE('now') AND (d.homeId = ? OR u.homeId = ?)
`).get(user.homeId, user.homeId);

console.log('Logs Today:', logsToday);
