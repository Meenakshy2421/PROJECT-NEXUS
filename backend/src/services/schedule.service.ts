import * as cron from 'node-cron';
import { db } from '../config/database';

let activeJobs: cron.ScheduledTask[] = [];

export const reloadSchedules = () => {
  // Stop existing jobs
  activeJobs.forEach(job => job.stop());
  activeJobs = [];

  try {
    const schedules: any = db.prepare('SELECT * FROM Schedule WHERE enabled = 1').all();

    schedules.forEach((schedule: any) => {
      if (cron.validate(schedule.cronExpression)) {
        const job = cron.schedule(schedule.cronExpression, () => {
          console.log(`Executing schedule: ${schedule.name}`);
          
          const action = JSON.parse(schedule.action);
          
          const device: any = db.prepare('SELECT currentState FROM Device WHERE id = ?').get(schedule.deviceId);
          if (device) {
            let currentState = {};
            try { currentState = JSON.parse(device.currentState || '{}'); } catch(e){}
            currentState = { ...currentState, [action.command]: action.value };
            db.prepare('UPDATE Device SET currentState = ? WHERE id = ?').run(JSON.stringify(currentState), schedule.deviceId);
            
            // Log it
            db.prepare(`
              INSERT INTO AuditLog (id, userId, username, action, deviceId, deviceName, newValue)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(
              require('crypto').randomUUID(),
              schedule.userId,
              'System (Schedule)',
              action.command,
              schedule.deviceId,
              'Device',
              JSON.stringify({ [action.command]: action.value })
            );
          }
        });
        activeJobs.push(job);
      }
    });

    console.log(`Loaded ${activeJobs.length} active schedules.`);
  } catch (error) {
    console.error('Failed to load schedules:', error);
  }
};
