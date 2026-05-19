import { Request, Response } from 'express';
import { db } from '../config/database';
import crypto from 'crypto';

export const getRooms = async (req: any, res: Response) => {
  try {
    const { homeId } = req.user;
    const rooms = db.prepare('SELECT * FROM Room WHERE homeId = ?').all(homeId);
    res.json({ rooms });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
};

export const createRoom = async (req: any, res: Response) => {
  try {
    const { id: userId, role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, icon, color } = req.body;
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO Room (id, name, icon, color, userId, homeId) VALUES (?, ?, ?, ?, ?, ?)').run(id, name, icon, color, userId, homeId);
    res.status(201).json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create room' });
  }
};

export const updateRoom = async (req: any, res: Response) => {
  try {
    const { role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, icon, color } = req.body;
    db.prepare('UPDATE Room SET name = ?, icon = ?, color = ? WHERE id = ? AND homeId = ?').run(name, icon, color, req.params.id, homeId);
    res.json({ success: true, message: 'Room updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update room' });
  }
};

export const deleteRoom = async (req: any, res: Response) => {
  try {
    const { role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    db.prepare('UPDATE Device SET roomId = NULL WHERE roomId = ? AND homeId = ?').run(req.params.id, homeId);
    db.prepare('DELETE FROM Room WHERE id = ? AND homeId = ?').run(req.params.id, homeId);
    res.json({ success: true, message: 'Room deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete room' });
  }
};

export const getDevicesInRoom = async (req: any, res: Response) => {
  try {
    const { id, role, homeId } = req.user;
    let devices;

    if (role === 'HOME_ADMIN') {
        devices = db.prepare('SELECT * FROM Device WHERE roomId = ? AND homeId = ?').all(req.params.id, homeId);
    } else {
        devices = db.prepare(`
            SELECT d.* FROM Device d 
            JOIN UserDeviceAccess a ON d.id = a.deviceId 
            WHERE d.roomId = ? AND d.homeId = ? AND a.userId = ?
        `).all(req.params.id, homeId, id);
    }

    res.json({ devices });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get room devices' });
  }
};
