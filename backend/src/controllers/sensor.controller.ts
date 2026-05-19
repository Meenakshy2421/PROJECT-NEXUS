
import { Request, Response } from 'express';
import { SensorService } from '../services/sensor.service';
import { db } from '../config/database';

export const getSensorHistory = async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    const { startDate, endDate, range } = req.query;
    
    let start = String(startDate || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    const end = String(endDate || new Date().toISOString());

    if (range) {
      let hours = 24;
      if (range === '7d') hours = 24 * 7;
      if (range === '30d') hours = 24 * 30;
      start = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    }

    const history = SensorService.getHistory(deviceId as string, start, end);
    res.json({ success: true, history });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSensorStatistics = async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    const { range } = req.query; // 24h, 7d, 30d

    let hours = 24;
    if (range === '7d') hours = 24 * 7;
    if (range === '30d') hours = 24 * 30;

    const stats = SensorService.getStatistics(deviceId as string, hours);
    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getDashboardSummary = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const startTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    // 1. Get average across all sensors (current average)
    const currentDevices = db.prepare(`
      SELECT currentState FROM Device 
      WHERE userId = ? AND (type = 'sensor' OR type = 'temp_humid' OR type = 'wsdcg' OR type = 'temperature')
    `).all(userId) as any[];

    let currentSum = 0;
    let currentCount = 0;
    for (const d of currentDevices) {
      try {
        const state = JSON.parse(d.currentState || '{}');
        const temp = Array.isArray(state) 
          ? state.find((s: any) => s.code === 'va_temperature' || s.code === 'temperature' || s.code === 'temperature_current')?.value
          : (state.va_temperature || state.temperature);
        
        if (temp !== undefined && temp !== null) {
          currentSum += Number(temp);
          currentCount++;
        }
      } catch(e) {}
    }

    // 2. Get historical peak/low/avg from SensorHistory for the last 24 hours
    const stats = db.prepare(`
      SELECT 
        AVG(temperature) as avgTemp,
        MAX(temperature) as maxTemp,
        MIN(temperature) as minTemp
      FROM SensorHistory 
      WHERE deviceId IN (SELECT id FROM Device WHERE userId = ?) 
      AND timestamp >= ?
    `).get(userId, startTime) as any;

    // 3. Count low battery devices
    const lowBattery = db.prepare(`
      SELECT id, name, currentState FROM Device 
      WHERE userId = ? AND isOnline = 1
    `).all(userId) as any[];

    const lowBatteryDevices = lowBattery.filter(d => {
      try {
        const state = JSON.parse(d.currentState || '{}');
        const batt = Array.isArray(state)
          ? state.find((s: any) => s.code === 'battery_percentage' || s.code === 'battery')?.value
          : (state.battery_percentage || state.battery);
        return batt !== undefined && Number(batt) < 20;
      } catch { return false; }
    });

    res.json({
      success: true,
      summary: {
        avgTemp: stats?.avgTemp || (currentCount > 0 ? currentSum / currentCount : null),
        maxTemp: stats?.maxTemp || (currentCount > 0 ? currentSum / currentCount : null),
        minTemp: stats?.minTemp || (currentCount > 0 ? currentSum / currentCount : null),
        lowBatteryCount: lowBatteryDevices.length,
        lowBatteryDevices: lowBatteryDevices.map(d => ({ id: d.id, name: d.name }))
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSensorSettings = async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    
    // Check if device exists first
    const device = db.prepare('SELECT id FROM Device WHERE id = ?').get(deviceId);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    let settings = db.prepare('SELECT * FROM SensorSettings WHERE deviceId = ?').get(deviceId) as any;
    
    if (!settings) {
      // Create default settings if they don't exist
      db.prepare('INSERT INTO SensorSettings (deviceId) VALUES (?)').run(deviceId);
      settings = db.prepare('SELECT * FROM SensorSettings WHERE deviceId = ?').get(deviceId);
    }
    
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateSensorSettings = async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    const { 
      highThreshold, 
      highHighThreshold, 
      lowThreshold, 
      lowLowThreshold, 
      rateOfChange, 
      duration, 
      cooldown 
    } = req.body;

    db.prepare(`
      UPDATE SensorSettings 
      SET 
        highThreshold = ?, 
        highHighThreshold = ?, 
        lowThreshold = ?, 
        lowLowThreshold = ?, 
        rateOfChange = ?, 
        duration = ?, 
        cooldown = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE deviceId = ?
    `).run(
      highThreshold, 
      highHighThreshold, 
      lowThreshold, 
      lowLowThreshold, 
      rateOfChange, 
      duration, 
      cooldown, 
      deviceId
    );

    res.json({ success: true, message: 'Settings updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
