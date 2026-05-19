
import { db } from '../config/database';

export class SensorService {
  /**
   * Records a snapshot of sensor data into the history table
   */
  public static recordHistory(deviceId: string, temperature: number | null, humidity: number | null, battery?: number | null) {
    db.prepare(`
      INSERT INTO SensorHistory (id, deviceId, temperature, humidity, battery, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), deviceId, temperature, humidity, battery || null, new Date().toISOString());
  }

  /**
   * Retrieves history for a specific device and time range
   */
  public static getHistory(deviceId: string, startDate: string, endDate: string) {
    return db.prepare(`
      SELECT temperature, humidity, battery, timestamp
      FROM SensorHistory
      WHERE deviceId = ? AND timestamp BETWEEN ? AND ?
      ORDER BY timestamp ASC
    `).all(deviceId, startDate, endDate) as any[];
  }

  /**
   * Calculates statistics for a device over a given period
   */
  public static getStatistics(deviceId: string, rangeHours: number) {
    const startTime = new Date(Date.now() - rangeHours * 60 * 60 * 1000).toISOString();
    
    const stats = db.prepare(`
      SELECT 
        AVG(temperature) as avgTemp,
        MIN(temperature) as minTemp,
        MAX(temperature) as maxTemp,
        AVG(humidity) as avgHum,
        MIN(humidity) as minHum,
        MAX(humidity) as maxHum
      FROM SensorHistory
      WHERE deviceId = ? AND timestamp >= ?
    `).get(deviceId, startTime) as any;

    const current = db.prepare(`
      SELECT temperature, humidity, timestamp 
      FROM SensorHistory 
      WHERE deviceId = ? 
      ORDER BY timestamp DESC LIMIT 1
    `).get(deviceId) as any;

    const previous = db.prepare(`
      SELECT temperature, humidity 
      FROM SensorHistory 
      WHERE deviceId = ? 
      ORDER BY timestamp DESC LIMIT 1 OFFSET 1
    `).get(deviceId) as any;

    const trend = {
      temp: previous ? (current.temperature > previous.temperature ? 'rising' : 'falling') : 'stable',
      hum: previous ? (current.humidity > previous.humidity ? 'rising' : 'falling') : 'stable'
    };

    return {
      ...stats,
      current,
      trend,
      heatIndex: this.calculateHeatIndex(current?.temperature, current?.humidity),
      dewPoint: this.calculateDewPoint(current?.temperature, current?.humidity)
    };
  }

  /**
   * Heat Index Calculation (Simplified)
   */
  private static calculateHeatIndex(T: number, RH: number): number | null {
    if (T === undefined || RH === undefined) return null;
    // Simple formula for Celsius
    return T + 0.5555 * (6.11 * Math.exp(5417.753 * (1/273.16 - 1/(273.15 + T))) * (RH/100) - 10);
  }

  /**
   * Dew Point Calculation (Magnus formula)
   */
  private static calculateDewPoint(T: number, RH: number): number | null {
    if (T === undefined || RH === undefined) return null;
    const a = 17.27;
    const b = 237.7;
    const alpha = ((a * T) / (b + T)) + Math.log(RH / 100);
    return (b * alpha) / (a - alpha);
  }
}

import crypto from 'crypto';
