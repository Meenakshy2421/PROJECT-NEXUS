import Database, { type Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(__dirname, '../../database.sqlite');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db: DatabaseType = new Database(dbPath, { verbose: console.log });
db.pragma('journal_mode = WAL');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Home (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      adminId TEXT NOT NULL,
      inviteCode TEXT UNIQUE,
      privacyMode BOOLEAN DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS Badge (
      id TEXT PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      threshold INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS UserBadge (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      badgeId TEXT NOT NULL,
      earnedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(badgeId) REFERENCES Badge(id),
      UNIQUE(userId, badgeId)
    );

    CREATE TABLE IF NOT EXISTS User (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      name TEXT,
      role TEXT DEFAULT 'HOME_ADMIN',
      homeId TEXT,
      expiresAt DATETIME,
      resetToken TEXT,
      resetExpires DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(homeId) REFERENCES Home(id)
    );

    CREATE TABLE IF NOT EXISTS UserDeviceAccess (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      deviceId TEXT NOT NULL,
      canControl BOOLEAN DEFAULT 1,
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(deviceId) REFERENCES Device(id)
    );

    CREATE TABLE IF NOT EXISTS TuyaAccount (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      accessId TEXT NOT NULL,
      accessSecret TEXT NOT NULL,
      region TEXT NOT NULL,
      uid TEXT,
      lastSync DATETIME,
      FOREIGN KEY(userId) REFERENCES User(id)
    );

    CREATE TABLE IF NOT EXISTS Room (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      userId TEXT NOT NULL,
      homeId TEXT,
      deviceOrder TEXT,
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(homeId) REFERENCES Home(id)
    );

    CREATE TABLE IF NOT EXISTS Device (
      id TEXT PRIMARY KEY,
      tuyaDeviceId TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      displayName TEXT,
      type TEXT,
      roomId TEXT,
      userId TEXT NOT NULL,
      homeId TEXT,
      isOnline BOOLEAN DEFAULT 1,
      currentState TEXT,
      capabilities TEXT,
      lastSeen DATETIME,
      isIgnored BOOLEAN DEFAULT 0,
      FOREIGN KEY(roomId) REFERENCES Room(id),
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(homeId) REFERENCES Home(id)
    );

    CREATE TABLE IF NOT EXISTS AuditLog (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      username TEXT,
      action TEXT NOT NULL,
      deviceId TEXT,
      deviceName TEXT,
      oldValue TEXT,
      newValue TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      ipAddress TEXT,
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(deviceId) REFERENCES Device(id)
    );

    CREATE TABLE IF NOT EXISTS Scene (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT,
      actions TEXT,
      userId TEXT NOT NULL,
      homeId TEXT,
      isActive BOOLEAN DEFAULT 1,
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(homeId) REFERENCES Home(id)
    );

    CREATE TABLE IF NOT EXISTS Schedule (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      deviceId TEXT NOT NULL,
      action TEXT NOT NULL,
      cronExpression TEXT NOT NULL,
      enabled BOOLEAN DEFAULT 1,
      userId TEXT NOT NULL,
      homeId TEXT,
      FOREIGN KEY(deviceId) REFERENCES Device(id),
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(homeId) REFERENCES Home(id)
    );

    CREATE TABLE IF NOT EXISTS SharedAccess (
      id TEXT PRIMARY KEY,
      ownerId TEXT NOT NULL,
      guestEmail TEXT NOT NULL,
      permissions TEXT,
      expiresAt DATETIME,
      FOREIGN KEY(ownerId) REFERENCES User(id)
    );

    CREATE TABLE IF NOT EXISTS Automation (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      triggerDeviceId TEXT NOT NULL,
      triggerCondition TEXT NOT NULL,
      actionDeviceId TEXT NOT NULL,
      actionData TEXT NOT NULL,
      enabled BOOLEAN DEFAULT 1,
      userId TEXT NOT NULL,
      homeId TEXT,
      FOREIGN KEY(triggerDeviceId) REFERENCES Device(id),
      FOREIGN KEY(actionDeviceId) REFERENCES Device(id),
      FOREIGN KEY(userId) REFERENCES User(id),
      FOREIGN KEY(homeId) REFERENCES Home(id)
    );

    CREATE TABLE IF NOT EXISTS SensorHistory (
      id TEXT PRIMARY KEY,
      deviceId TEXT NOT NULL,
      temperature REAL,
      humidity REAL,
      battery INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(deviceId) REFERENCES Device(id)
    );

    CREATE TABLE IF NOT EXISTS SensorSettings (
      deviceId TEXT PRIMARY KEY,
      highThreshold REAL DEFAULT 35.0,
      highHighThreshold REAL DEFAULT 45.0,
      lowThreshold REAL DEFAULT 10.0,
      lowLowThreshold REAL DEFAULT 0.0,
      rateOfChange REAL DEFAULT 5.0,
      duration INTEGER DEFAULT 5,
      cooldown INTEGER DEFAULT 10,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(deviceId) REFERENCES Device(id)
    );
  `);
  console.log('Database initialized successfully.');

  // Migration: Update SensorHistory columns if needed
  try {
    db.prepare("SELECT temperature FROM SensorHistory LIMIT 1").get();
  } catch (e) {
    console.log('Migrating database: Updating SensorHistory table columns');
    db.exec(`
      DROP TABLE IF EXISTS SensorHistory;
      CREATE TABLE SensorHistory (
        id TEXT PRIMARY KEY,
        deviceId TEXT NOT NULL,
        temperature REAL,
        humidity REAL,
        battery INTEGER,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(deviceId) REFERENCES Device(id)
      );
    `);
  }

  // Migration: Add isIgnored to Device table if it doesn't exist
  try {
    db.prepare("SELECT isIgnored FROM Device LIMIT 1").get();
  } catch (e) {
    console.log('Migrating database: Adding isIgnored column to Device table');
    db.exec("ALTER TABLE Device ADD COLUMN isIgnored BOOLEAN DEFAULT 0");
  }

  // Migration: Add severity to AuditLog table if it doesn't exist
  try {
    db.prepare("SELECT severity FROM AuditLog LIMIT 1").get();
  } catch (e) {
    console.log('Migrating database: Adding severity column to AuditLog table');
    db.exec("ALTER TABLE AuditLog ADD COLUMN severity TEXT DEFAULT 'INFO'");
  }

  // Migration: Add password reset columns to User table if they don't exist
  try {
    db.prepare("SELECT password_reset_token FROM User LIMIT 1").get();
  } catch (e) {
    console.log('Migrating database: Adding password reset columns to User table');
    db.exec("ALTER TABLE User ADD COLUMN password_reset_token TEXT");
    db.exec("ALTER TABLE User ADD COLUMN password_reset_expires DATETIME");
  }

  // Initialize System Settings
  db.exec(`
    CREATE TABLE IF NOT EXISTS SystemSettings (
      key TEXT PRIMARY KEY,
      value TEXT,
      description TEXT,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const defaultSettings = [
    ['TUYA_ACCESS_ID', '', 'Tuya Cloud Access ID'],
    ['TUYA_ACCESS_SECRET', '', 'Tuya Cloud Access Secret'],
    ['TUYA_REGION', 'us', 'Tuya API Region (us, eu, cn, etc.)'],
    ['MAINTENANCE_MODE', 'false', 'Enable/Disable maintenance mode'],
    ['ALLOW_REGISTRATION', 'true', 'Allow new users to sign up'],
    ['SYSTEM_NAME', 'Project Nexus', 'Platform Branding Name'],
    ['SESSION_TIMEOUT', '1440', 'Session timeout in minutes'],
    ['SMTP_SERVER', '', 'SMTP Server Address'],
    ['SMTP_PORT', '587', 'SMTP Port'],
    ['SMTP_USER', '', 'SMTP Username'],
    ['SMTP_PASS', '', 'SMTP Password'],
    ['SMTP_FROM', 'nexus@example.com', 'SMTP From Email'],
    ['GUEST_ACCESS_ENABLED', 'true', 'Allow guest user creation'],
    ['EMAIL_VERIFICATION_REQUIRED', 'false', 'Require email verification']
  ];
  const insert = db.prepare('INSERT OR IGNORE INTO SystemSettings (key, value, description) VALUES (?, ?, ?)');
  defaultSettings.forEach(s => insert.run(s[0], s[1], s[2]));

  // Migrations
  try { db.exec(`ALTER TABLE User ADD COLUMN resetToken TEXT`); } catch (e) {}
  try { db.exec(`ALTER TABLE User ADD COLUMN resetExpires DATETIME`); } catch (e) {}
  try { db.exec(`ALTER TABLE User ADD COLUMN password_reset_token TEXT`); } catch (e) {}
  try { db.exec(`ALTER TABLE User ADD COLUMN password_reset_expires DATETIME`); } catch (e) {}
}
