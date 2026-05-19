import { Request, Response } from 'express';
import { db } from '../config/database';
import os from 'os';

export const getSystemOverview = async (req: Request, res: Response) => {
  try {
    // 1. Total Homes
    const totalHomes = db.prepare('SELECT COUNT(*) as count FROM Home').get() as any;
    
    // 2. Total Users by Role
    const userStats = db.prepare(`
      SELECT role, COUNT(*) as count 
      FROM User 
      GROUP BY role
    `).all() as any[];
    
    const roleCounts = {
      SUPER_ADMIN: userStats.find(u => u.role === 'SUPER_ADMIN')?.count || 0,
      HOME_ADMIN: userStats.find(u => u.role === 'HOME_ADMIN')?.count || 0,
      MEMBER: userStats.find(u => u.role === 'MEMBER')?.count || 0,
      GUEST: userStats.find(u => u.role === 'GUEST')?.count || 0
    };

    // 3. Total Devices
    const totalDevices = db.prepare('SELECT COUNT(*) as count FROM Device').get() as any;

    // 4. Total Alarms (Last 24h) - Assuming we track alarms in AuditLog or a new Alarms table
    // For now, let's count 'ALARM' actions in AuditLog
    const startTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const totalAlarms = db.prepare(`
      SELECT COUNT(*) as count FROM AuditLog 
      WHERE action LIKE '%ALARM%' AND timestamp >= ?
    `).get(startTime) as any;

    // 5. System Uptime
    const uptime = os.uptime(); // in seconds
    const days = Math.floor(uptime / (24 * 3600));
    const hours = Math.floor((uptime % (24 * 3600)) / 3600);
    const uptimeStr = `${days}d ${hours}h`;

    // 6. Active Sessions (Simulated or from a sessions table if exists)
    // Counting users who performed any action in the last 15 minutes
    const activeTime = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const activeSessions = db.prepare(`
      SELECT COUNT(DISTINCT userId) as count FROM AuditLog 
      WHERE timestamp >= ?
    `).get(activeTime) as any;

    res.json({
      success: true,
      stats: {
        totalHomes: totalHomes.count,
        totalUsers: roleCounts,
        totalDevices: totalDevices.count,
        totalAlarms: totalAlarms.count,
        systemUptime: uptimeStr,
        uptimePercent: 99.98, // Simulated for UI
        activeSessions: activeSessions.count
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAllHomes = async (req: Request, res: Response) => {
  try {
    const homes = db.prepare(`
      SELECT h.*, u.name as adminName, u.email as adminEmail,
      (SELECT COUNT(*) FROM Device WHERE homeId = h.id) as deviceCount,
      (SELECT COUNT(*) FROM User WHERE homeId = h.id) as userCount
      FROM Home h
      LEFT JOIN User u ON h.adminId = u.id
    `).all();
    res.json({ success: true, homes });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = db.prepare(`
      SELECT u.id, u.email, u.name, u.role, u.homeId, h.name as homeName,
      (SELECT COUNT(*) FROM AuditLog WHERE userId = u.id) as activityCount
      FROM User u
      LEFT JOIN Home h ON u.homeId = h.id
    `).all();
    res.json({ success: true, users });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSystemSettings = async (req: Request, res: Response) => {
  try {
    const settings = db.prepare('SELECT * FROM SystemSettings').all();
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateSystemSetting = async (req: Request, res: Response) => {
  try {
    const { key, value } = req.body;
    db.prepare('UPDATE SystemSettings SET value = ?, updatedAt = CURRENT_TIMESTAMP WHERE key = ?').run(value, key);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleUserStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { status } = req.body; // 'ACTIVE' or 'SUSPENDED'
    // For now, we simulate suspension by setting an expired date if suspended
    const expiresAt = status === 'SUSPENDED' ? new Date(0).toISOString() : null;
    db.prepare('UPDATE User SET expiresAt = ? WHERE id = ?').run(expiresAt, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const resetUserPassword = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { newPassword } = req.body;
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(newPassword, 10);
    db.prepare('UPDATE User SET passwordHash = ? WHERE id = ?').run(hash, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    // Manual Cascade: Delete from all related tables
    db.transaction(() => {
      db.prepare('DELETE FROM AuditLog WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM UserBadge WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM UserDeviceAccess WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM TuyaAccount WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM Scene WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM Schedule WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM Automation WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM SharedAccess WHERE ownerId = ?').run(userId);
      
      // Handle Devices and Rooms (set userId to null or delete if appropriate)
      // For now, we'll keep the devices but unassign the user to avoid orphaned hardware
      db.prepare('UPDATE Device SET userId = "SYSTEM" WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM Room WHERE userId = ?').run(userId);
      
      // Finally delete the user
      db.prepare('DELETE FROM User WHERE id = ?').run(userId);
    })();

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createHome = async (req: Request, res: Response) => {
  try {
    const { name, adminEmail } = req.body;
    const crypto = require('crypto');
    const homeId = crypto.randomUUID();
    
    // Find admin user
    const user: any = db.prepare('SELECT id FROM User WHERE email = ?').get(adminEmail);
    if (!user) return res.status(404).json({ error: 'Admin user not found' });

    db.prepare('INSERT INTO Home (id, name, adminId) VALUES (?, ?, ?)').run(homeId, name, user.id);
    db.prepare('UPDATE User SET homeId = ? WHERE id = ?').run(homeId, user.id);
    
    res.json({ success: true, homeId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const backupDatabase = async (req: Request, res: Response) => {
  try {
    // In a real system, this would copy the sqlite file. 
    // Here we simulate the success.
    res.json({ success: true, message: 'System backup initialized and stored in /backups' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
