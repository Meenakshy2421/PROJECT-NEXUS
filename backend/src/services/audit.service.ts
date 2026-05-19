import { db } from '../config/database';
import crypto from 'crypto';

interface AuditLogEntry {
  userId: string;
  username: string;
  action: string;
  deviceId?: string;
  deviceName?: string;
  oldValue?: any;
  newValue?: any;
  severity?: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  ipAddress?: string;
}

export const logAudit = (entry: AuditLogEntry) => {
  try {
    // Check if privacy mode is enabled for this user's home
    const home: any = db.prepare('SELECT privacyMode FROM Home h JOIN User u ON h.id = u.homeId WHERE u.id = ?').get(entry.userId);
    
    if (home?.privacyMode && entry.severity !== 'CRITICAL') {
      console.log(`[PRIVACY MODE] Skipping non-critical audit log for user ${entry.username}`);
      return;
    }

    db.prepare(`
      INSERT INTO AuditLog (id, userId, username, action, deviceId, deviceName, oldValue, newValue, severity, ipAddress)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      entry.userId,
      entry.username,
      entry.action,
      entry.deviceId || null,
      entry.deviceName || null,
      entry.oldValue ? JSON.stringify(entry.oldValue) : null,
      entry.newValue ? JSON.stringify(entry.newValue) : null,
      entry.severity || 'INFO',
      entry.ipAddress || null
    );
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
};
