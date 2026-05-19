import { Request, Response } from 'express';
import { db } from '../config/database';
import crypto from 'crypto';

export const getAutomations = async (req: any, res: Response) => {
  try {
    const automations = db.prepare('SELECT * FROM Automation WHERE homeId = ?').all(req.user.homeId);
    res.json({ automations: automations.map((a: any) => ({
      ...a,
      triggerCondition: JSON.parse(a.triggerCondition),
      actionData: JSON.parse(a.actionData)
    })) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch automations' });
  }
};

export const createAutomation = async (req: any, res: Response) => {
  try {
    const { id: userId, homeId } = req.user;
    const { name, triggerDeviceId, triggerCondition, actionDeviceId, actionData, enabled } = req.body;
    
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO Automation (id, name, triggerDeviceId, triggerCondition, actionDeviceId, actionData, enabled, userId, homeId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, 
      name, 
      triggerDeviceId, 
      JSON.stringify(triggerCondition), 
      actionDeviceId, 
      JSON.stringify(actionData), 
      enabled ? 1 : 0, 
      userId, 
      homeId
    );
    
    res.status(201).json({ success: true, id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create automation' });
  }
};

export const updateAutomation = async (req: any, res: Response) => {
  try {
    const { homeId } = req.user;
    const { name, triggerDeviceId, triggerCondition, actionDeviceId, actionData, enabled } = req.body;
    
    db.prepare(`
      UPDATE Automation 
      SET name = ?, triggerDeviceId = ?, triggerCondition = ?, actionDeviceId = ?, actionData = ?, enabled = ?
      WHERE id = ? AND homeId = ?
    `).run(
      name, 
      triggerDeviceId, 
      JSON.stringify(triggerCondition), 
      actionDeviceId, 
      JSON.stringify(actionData), 
      enabled ? 1 : 0, 
      req.params.id, 
      homeId
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update automation' });
  }
};

export const deleteAutomation = async (req: any, res: Response) => {
  try {
    db.prepare('DELETE FROM Automation WHERE id = ? AND homeId = ?').run(req.params.id, req.user.homeId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete automation' });
  }
};
