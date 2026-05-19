import { Request, Response } from 'express';
import { db } from '../config/database';

export const getAuditLogs = async (req: any, res: Response) => {
  try {
    const { deviceId, limit = 50 } = req.query;
    const { id, role, homeId } = req.user;
    
    let query = 'SELECT a.* FROM AuditLog a';
    const params: any[] = [];

    if (role === 'HOME_ADMIN') {
      // Admin sees logs for users in their home, or devices in their home
      query += `
        LEFT JOIN Device d ON a.deviceId = d.id
        LEFT JOIN User u ON a.userId = u.id
        WHERE (d.homeId = ? OR u.homeId = ?)
      `;
      params.push(homeId, homeId);
      
      if (deviceId) {
        query += ' AND a.deviceId = ?';
        params.push(deviceId);
      }
    } else {
      // Member/Guest only sees logs for devices they have access to
      query += ' JOIN UserDeviceAccess uba ON a.deviceId = uba.deviceId WHERE uba.userId = ?';
      params.push(id);
      
      if (deviceId) {
        query += ' AND a.deviceId = ?';
        params.push(deviceId);
      }
    }

    query += ' ORDER BY a.timestamp DESC LIMIT ?';
    params.push(limit);

    const logs = db.prepare(query).all(...params);
    res.json({ logs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
};

export const getAuditStats = async (req: any, res: Response) => {
  try {
    const { homeId } = req.user;

    const totalToday: any = db.prepare(`
      SELECT COUNT(DISTINCT a.id) as count FROM AuditLog a 
      LEFT JOIN Device d ON a.deviceId = d.id 
      LEFT JOIN User u ON a.userId = u.id
      WHERE DATE(a.timestamp) = DATE('now') AND (d.homeId = ? OR u.homeId = ?)
    `).get(homeId, homeId);

    const mostActiveDevice: any = db.prepare(`
      SELECT a.deviceName, COUNT(DISTINCT a.id) as count FROM AuditLog a 
      LEFT JOIN Device d ON a.deviceId = d.id 
      LEFT JOIN User u ON a.userId = u.id
      WHERE (d.homeId = ? OR u.homeId = ?) AND a.deviceName IS NOT NULL
      GROUP BY a.deviceName ORDER BY count DESC LIMIT 1
    `).get(homeId, homeId);
    
    res.json({
      totalToday: totalToday?.count || 0,
      mostActiveDevice: mostActiveDevice || null
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit stats' });
  }
};
