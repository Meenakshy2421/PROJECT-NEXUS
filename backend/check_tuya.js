const Database = require('better-sqlite3');
const db = new Database('database.sqlite');
const accounts = db.prepare('SELECT * FROM TuyaAccount').all();
console.log(JSON.stringify(accounts, null, 2));
