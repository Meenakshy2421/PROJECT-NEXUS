import { db } from '../config/database';
import crypto from 'crypto';

export interface ActivityLogOptions {
  userId: string;
  username?: string;
  action: string;
  deviceId?: string;
  deviceName?: string;
  oldValue?: string;
  newValue?: string;
  ipAddress?: string;
}

export const logActivity = (options: ActivityLogOptions) => {
  try {
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO AuditLog (id, userId, username, action, deviceId, deviceName, oldValue, newValue, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      options.userId,
      options.username || 'System',
      options.action,
      options.deviceId || null,
      options.deviceName || null,
      options.oldValue || null,
      options.newValue || null,
      new Date().toISOString()
    );
    return id;
  } catch (error) {
    console.error('Failed to log activity:', error);
    return null;
  }
};
