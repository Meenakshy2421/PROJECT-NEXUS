import { Request, Response } from 'express';
import { db } from '../config/database';
import crypto from 'crypto';
import { reloadSchedules } from '../services/schedule.service';

export const getSchedules = async (req: any, res: Response) => {
  try {
    const schedules = db.prepare('SELECT * FROM Schedule WHERE homeId = ?').all(req.user.homeId);
    res.json({ schedules });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch schedules' });
  }
};

export const createSchedule = async (req: any, res: Response) => {
  try {
    const { id: userId, role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, deviceId, action, cronExpression, enabled } = req.body;
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO Schedule (id, name, deviceId, action, cronExpression, enabled, userId, homeId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, name, deviceId, JSON.stringify(action), cronExpression, enabled ? 1 : 0, userId, homeId);
      
    reloadSchedules(); // Reload memory cron jobs
    res.status(201).json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create schedule' });
  }
};

export const updateSchedule = async (req: any, res: Response) => {
  try {
    const { role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, deviceId, action, cronExpression, enabled } = req.body;
    db.prepare('UPDATE Schedule SET name = ?, deviceId = ?, action = ?, cronExpression = ?, enabled = ? WHERE id = ? AND homeId = ?')
      .run(name, deviceId, JSON.stringify(action), cronExpression, enabled ? 1 : 0, req.params.id, homeId);
      
    reloadSchedules();
    res.json({ success: true, message: 'Schedule updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update schedule' });
  }
};

export const deleteSchedule = async (req: any, res: Response) => {
  try {
    const { role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    db.prepare('DELETE FROM Schedule WHERE id = ? AND homeId = ?').run(req.params.id, homeId);
    reloadSchedules();
    res.json({ success: true, message: 'Schedule deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete schedule' });
  }
};
