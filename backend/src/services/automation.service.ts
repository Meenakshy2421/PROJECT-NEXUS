import { db } from '../config/database';
import { TuyaService } from './tuya.service';
import { decrypt } from '../utils/crypto';
import { io } from '../server';

export class AutomationService {
  /**
   * Evaluates all enabled automations for a given device state change.
   * @param deviceId The ID of the device whose state changed.
   * @param newState The new state object.
   * @param homeId The home ID context.
   */
  public static async evaluate(deviceId: string, newState: any, homeId: string) {
    try {
      // 1. Log sensor history if it's a sensor value
      this.logHistory(deviceId, newState);

      // 2. Fetch enabled automations triggered by this device
      const automations = db.prepare('SELECT * FROM Automation WHERE triggerDeviceId = ? AND enabled = 1 AND homeId = ?')
        .all(deviceId, homeId);

      for (const automation of automations as any[]) {
        const condition = JSON.parse(automation.triggerCondition);
        const actionData = JSON.parse(automation.actionData);

        if (this.checkCondition(newState, condition)) {
          console.log(`[AUTOMATION] Triggered: ${automation.name}`);
          await this.executeAction(automation.actionDeviceId, actionData, automation.homeId);
        }
      }
    } catch (error) {
      console.error('[AUTOMATION SERVICE ERROR]', error);
    }
  }

  private static logHistory(deviceId: string, newState: any) {
    // Extract sensor values
    const temp = newState.va_temperature || newState.temp_current || newState.temperature;
    const hum = newState.va_humidity || newState.humidity_value || newState.humidity;
    const batt = newState.battery_percentage || newState.battery;

    if (temp !== undefined || hum !== undefined) {
      db.prepare(`
        INSERT INTO SensorHistory (id, deviceId, temperature, humidity, battery, timestamp) 
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        require('crypto').randomUUID(), 
        deviceId, 
        temp !== undefined ? temp / 10 : null, 
        hum !== undefined ? hum : null, 
        batt !== undefined ? batt : null,
        new Date().toISOString()
      );
    }
  }

  private static checkCondition(state: any, condition: any): boolean {
    const { operator, value, key } = condition;
    let actualValue = state[key];
    if (actualValue === undefined) return false;

    // Handle decimal conversion for Tuya sensors
    if (['va_temperature', 'temp_current', 'temperature'].includes(key)) {
      actualValue = Number(actualValue) / 10;
    }

    switch (operator) {
      case '==': return actualValue == value;
      case '!=': return actualValue != value;
      case '>': return Number(actualValue) > Number(value);
      case '<': return Number(actualValue) < Number(value);
      case 'contains': return String(actualValue).includes(String(value));
      default: return false;
    }
  }

  private static async executeAction(deviceId: string, action: any, homeId: string) {
    try {
      const device: any = db.prepare('SELECT * FROM Device WHERE id = ? AND homeId = ?').get(deviceId, homeId);
      if (!device) return;

      const account: any = db.prepare('SELECT accessId, accessSecret, region FROM TuyaAccount WHERE userId = ?').get(device.userId);
      if (!account) return;

      const tuyaService = new TuyaService({
        accessId: account.accessId,
        accessSecret: decrypt(account.accessSecret),
        region: account.region
      });

      const { command, value } = action;
      const tuyaCode = command === 'switch' ? 'switch_led' : command;

      await tuyaService.sendCommand(device.tuyaDeviceId, [{ code: tuyaCode, value }]);

      // Update local DB
      let currentState = {};
      try { currentState = JSON.parse(device.currentState || '{}'); } catch(e){}
      currentState = { ...currentState as object, [tuyaCode]: value };
      db.prepare('UPDATE Device SET currentState = ? WHERE id = ?').run(JSON.stringify(currentState), deviceId);

      // Broadcast update via Socket.io
      io.to(`user_${device.userId}`).emit('device_update', { id: deviceId, currentState });
      
      console.log(`[AUTOMATION] Action executed: Set ${device.name} ${tuyaCode} to ${value}`);
    } catch (error) {
      console.error('[AUTOMATION ACTION ERROR]', error);
    }
  }
}
