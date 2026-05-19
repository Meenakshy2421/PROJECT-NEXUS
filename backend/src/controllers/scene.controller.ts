import { Request, Response } from 'express';
import { db } from '../config/database';
import { randomUUID as uuidv4 } from 'crypto';
import { TuyaService } from '../services/tuya.service';

export const getScenes = async (req: any, res: Response) => {
  try {
    const scenes = db.prepare('SELECT * FROM Scene WHERE homeId = ?').all(req.user.homeId);
    res.json({ scenes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch scenes' });
  }
};

export const createScene = async (req: any, res: Response) => {
  try {
    const { id: userId, role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, icon, actions } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO Scene (id, name, icon, actions, userId, homeId) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, name, icon || '', JSON.stringify(actions), userId, homeId);
    res.status(201).json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create scene' });
  }
};

export const updateScene = async (req: any, res: Response) => {
  try {
    const { role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, icon, actions, isActive } = req.body;
    db.prepare('UPDATE Scene SET name = ?, icon = ?, actions = ?, isActive = ? WHERE id = ? AND homeId = ?')
      .run(name, icon, JSON.stringify(actions), isActive ? 1 : 0, req.params.id, homeId);
    res.json({ success: true, message: 'Scene updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update scene' });
  }
};

export const deleteScene = async (req: any, res: Response) => {
  try {
    const { role, homeId } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    db.prepare('DELETE FROM Scene WHERE id = ? AND homeId = ?').run(req.params.id, homeId);
    res.json({ success: true, message: 'Scene deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete scene' });
  }
};

export const activateScene = async (req: any, res: Response) => {
  try {
    const { id, role, homeId } = req.user;
    
    // Check if scene exists and is active for this home
    const scene: any = db.prepare('SELECT actions FROM Scene WHERE id = ? AND homeId = ? AND isActive = 1').get(req.params.id, homeId);
    if (!scene) return res.status(404).json({ error: 'Scene not found or inactive' });

    const actions = JSON.parse(scene.actions);
    
    // If not admin, check if user has access to ALL devices in this scene this is simple logic, 
    // ideally scene activation might just fail for specific devices they don't have access to
    // for MVP we can just allow scene activation and skip inaccessible devices
    
    // In MVP, we just update the device states locally. 
    // In production we would loop over `actions` and make TuyaService calls
    for (const action of actions) {
      let device: any;
      if (role === 'HOME_ADMIN') {
         device = db.prepare('SELECT currentState FROM Device WHERE id = ? AND homeId = ?').get(action.deviceId, homeId);
      } else {
         device = db.prepare(`
           SELECT d.currentState FROM Device d
           JOIN UserDeviceAccess a ON d.id = a.deviceId
           WHERE d.id = ? AND d.homeId = ? AND a.userId = ? AND a.canControl = 1
         `).get(action.deviceId, homeId, id);
      }
      
      if (device) {
        let currentState = {};
        try { currentState = JSON.parse(device.currentState || '{}'); } catch(e){}
        currentState = { ...currentState, [action.command]: action.value };
        db.prepare('UPDATE Device SET currentState = ? WHERE id = ?').run(JSON.stringify(currentState), action.deviceId);
      }
    }

    res.json({ success: true, message: 'Scene activated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to activate scene' });
  }
};
