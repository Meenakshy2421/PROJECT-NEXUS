
import nodeCron from 'node-cron';
import { db } from '../config/database';
import { TuyaService } from './tuya.service';
import { SensorService } from './sensor.service';
import { decrypt } from '../utils/crypto';
import { io } from '../server';

export const initSensorPolling = () => {
  // Poll every 30 minutes
  nodeCron.schedule('*/30 * * * *', async () => {
    console.log('[SENSOR POLLING] Starting background sensor data collection...');
    
    // Get all Tuya accounts
    const accounts = db.prepare('SELECT * FROM TuyaAccount').all() as any[];
    
    for (const account of accounts) {
      try {
        const tuya = new TuyaService({
          accessId: account.accessId,
          accessSecret: decrypt(account.accessSecret),
          region: account.region
        });

        const devices = db.prepare(`
          SELECT id, tuyaDeviceId, type FROM Device 
          WHERE userId = ? AND (type = 'sensor' OR type = 'temp_humid' OR type = 'wsdcg' OR type = 'light')
        `).all(account.userId) as any[];

        for (const device of devices) {
          try {
            // Fetch latest status from Tuya
            const status = await tuya.getDeviceStatus(device.tuyaDeviceId);
            
            // Extract temp/hum/battery
            let temperature, humidity, battery;
            
            status.forEach((item: any) => {
              if (item.code === 'va_temperature' || item.code === 'temp_current') temperature = item.value;
              if (item.code === 'va_humidity' || item.code === 'humidity_value') humidity = item.value;
              if (item.code === 'battery_percentage' || item.code === 'battery') battery = item.value;
            });

            if (temperature !== undefined || humidity !== undefined) {
              // Record in history
              SensorService.recordHistory(device.id, temperature ?? null, humidity ?? null, battery ?? null);
              
              // Update device current state in DB
              const newState = JSON.stringify(status);
              db.prepare('UPDATE Device SET currentState = ?, lastSeen = ? WHERE id = ?')
                .run(newState, new Date().toISOString(), device.id);
                
              // Broadcast update via socket
              io.to(`user_${account.userId}`).emit('deviceUpdate', { 
                id: device.id, 
                currentState: newState,
                isOnline: 1 
              });
            }
          } catch (e: any) {
            console.error(`[SENSOR POLLING] Failed to poll device ${device.id}: ${e.message}`);
          }
        }
      } catch (e: any) {
        console.error(`[SENSOR POLLING] Failed to poll account ${account.id}: ${e.message}`);
      }
    }
  });
};
