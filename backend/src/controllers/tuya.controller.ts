import { Request, Response } from 'express';
import { db } from '../config/database';
import { TuyaService } from '../services/tuya.service';
import crypto from 'crypto';
import { encrypt, decrypt } from '../utils/crypto';
import { logAudit } from '../services/audit.service';

export const linkTuyaAccount = async (req: any, res: Response) => {
  try {
    let { accessId, accessSecret, region, uid } = req.body;
    accessId = accessId?.trim();
    accessSecret = accessSecret?.trim();
    region = region?.trim();
    uid = uid?.trim() || '';

    const userId = req.user.id;

    // First attempt to verify credentials
    const tuyaService = new TuyaService({ accessId, accessSecret, region });
    const token = await tuyaService.getToken();

    if (!token) {
      return res.status(400).json({ error: 'Failed to authenticate with Tuya API' });
    }

    // Encrypt secret and store
    const encryptedSecret = encrypt(accessSecret);
    
    // Upsert Tuya Account for User
    const existing = db.prepare('SELECT id FROM TuyaAccount WHERE userId = ?').get(userId);
    if (existing) {
      db.prepare('UPDATE TuyaAccount SET accessId = ?, accessSecret = ?, region = ?, uid = ?, lastSync = ? WHERE userId = ?')
        .run(accessId, encryptedSecret, region, uid, new Date().toISOString(), userId);
    } else {
      db.prepare('INSERT INTO TuyaAccount (id, userId, accessId, accessSecret, region, uid, lastSync) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), userId, accessId, encryptedSecret, region, uid, new Date().toISOString());
    }

    res.json({ success: true, message: 'Tuya account linked successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Server error linking Tuya account' });
  }
};

export const unlinkTuyaAccount = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    
    db.transaction(() => {
      db.prepare('DELETE FROM Device WHERE userId = ?').run(userId);
      db.prepare('DELETE FROM TuyaAccount WHERE userId = ?').run(userId);
    })();
    
    res.json({ success: true, message: 'Tuya account unlinked and devices removed' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to unlink Tuya account' });
  }
};

export const syncDevices = async (req: any, res: Response) => {
  try {
    const { id: userId, homeId } = req.user;
    const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);

    if (!account) {
      return res.status(404).json({ error: 'No Tuya account linked' });
    }

    const tuyaService = new TuyaService({
      accessId: account.accessId,
      accessSecret: decrypt(account.accessSecret),
      region: account.region,
    });

    try {
      const targetUid = account.uid;
      
      // 1. Get Home IDs
      let homeIds: string[] = [];
      const fetchHomeIds = async (endpoint: string) => {
        try {
          const res: any = await tuyaService.request('GET', endpoint);
          if (Array.isArray(res)) return res.map((h: any) => h.home_id);
          if (res?.list && Array.isArray(res.list)) return res.list.map((h: any) => h.home_id);
          if (res?.home_id) return [res.home_id];
          return [];
        } catch (e) { return []; }
      };

      homeIds = await fetchHomeIds('/v1.0/homes');
      if (homeIds.length === 0 && targetUid) {
        homeIds = await fetchHomeIds(`/v1.0/users/${targetUid}/homes`);
      }

      console.log(`[TUYA SYNC] Found home IDs: ${homeIds.join(', ')}`);

      // 2. Fetch Devices from Homes
      let cloudDevices: any[] = [];
      let homeSyncSuccess = false;
      for (const hId of homeIds) {
        try {
          const result: any = await tuyaService.request('GET', `/v1.0/homes/${hId}/devices`);
          const devices = Array.isArray(result) ? result : (result?.list || result?.devices || []);
          if (Array.isArray(devices)) {
            cloudDevices = [...cloudDevices, ...devices];
            homeSyncSuccess = true;
          }
        } catch (e) {
          console.log(`[TUYA SYNC] Failed to get devices for home ${hId}`);
        }
      }

      // 3. Fallback to global user devices ONLY if home sync yielded absolutely nothing or failed
      if (!homeSyncSuccess || cloudDevices.length === 0) {
        console.log('[TUYA SYNC] No home-based devices found, trying global user devices');
        const globalRes: any = await tuyaService.getDevices(targetUid);
        cloudDevices = Array.isArray(globalRes) ? globalRes : (globalRes?.list || globalRes?.devices || []);
      }

      console.log(`[TUYA SYNC] Total devices found in cloud: ${cloudDevices.length}`);

      // 4. Verification Check (Reconciliation Filter)
      // We'll keep the devices from the cloud list, but we can flag them or use this to filter.
      const finalDevices: any[] = [];
      for (const d of cloudDevices) {
        try {
          // Verify device still exists/accessible in the cloud
          // If the device was deleted from the App, this call often fails with "device not found" or similar
          await tuyaService.getDeviceStatus(d.id);
          finalDevices.push(d);
        } catch (e: any) {
          // If status fails, it's definitely a ghost device or completely inaccessible
          console.log(`[TUYA SYNC] Removing ghost device ${d.id} (${d.name}) - Status check failed: ${e.message}`);
        }
      }
      
      const reconciliationDevices = finalDevices;
      const cloudIds = reconciliationDevices.map((d: any) => d.id);

      // 5. Reconciliation with Local DB
      const localDevices = db.prepare('SELECT id, tuyaDeviceId FROM Device WHERE userId = ?').all(userId) as any[];
      
      let added = 0;
      let removed = 0;
      let updated = 0;

      db.transaction(() => {
        // Remove local devices not in cloud list
        for (const local of localDevices) {
          if (!cloudIds.includes(local.tuyaDeviceId)) {
            db.prepare('DELETE FROM SensorHistory WHERE deviceId = ?').run(local.id);
            db.prepare('DELETE FROM AuditLog WHERE deviceId = ?').run(local.id);
            db.prepare('DELETE FROM UserDeviceAccess WHERE deviceId = ?').run(local.id);
            db.prepare('DELETE FROM Device WHERE id = ?').run(local.id);
            removed++;
          }
        }

        // Add or Update
        for (const d of reconciliationDevices) {
          const existing = localDevices.find(l => l.tuyaDeviceId === d.id);
          const newState = JSON.stringify(d.status || d.state || {});
          const isOnline = d.online ? 1 : 0;
          const now = new Date().toISOString();

          const categoryMap: any = {
            'dj': 'light', 'kg': 'switch', 'cz': 'socket', 'pir': 'motion', 'mcs': 'contact', 'wsdcg': 'sensor'
          };
          const mappedType = categoryMap[d.category] || d.category;

          if (existing) {
            if (isOnline) {
              db.prepare(`
                UPDATE Device SET name = ?, type = ?, isOnline = ?, currentState = ?, lastSeen = ?
                WHERE id = ?
              `).run(d.name, mappedType, isOnline, newState, now, existing.id);
            } else {
              db.prepare(`
                UPDATE Device SET name = ?, type = ?, isOnline = ?, currentState = ?
                WHERE id = ?
              `).run(d.name, mappedType, isOnline, newState, existing.id);
            }
            updated++;
          } else {
            if (!homeId) continue;
            db.prepare(`
              INSERT INTO Device (id, tuyaDeviceId, name, displayName, type, userId, homeId, isOnline, currentState, lastSeen) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(crypto.randomUUID(), d.id, d.name, d.name, mappedType, userId, homeId, isOnline, newState, isOnline ? now : null);
            added++;
          }
        }
      })();

      res.json({ success: true, added, removed, updated, message: `Synced ${reconciliationDevices.length} devices. Added: ${added}, Removed: ${removed}, Updated: ${updated}` });
    } catch (innerError: any) {
      console.error('[TUYA SYNC CRITICAL ERROR]', innerError);
      throw innerError;
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Error syncing devices' });
  }
};

export const forceCleanDevices = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000)).toISOString();

    // Find devices that are offline AND lastSeen (last online) is > 7 days ago
    // OR devices that are offline and have never been seen online (lastSeen IS NULL)
    const devicesToCleanup = db.prepare(`
      SELECT id, name, tuyaDeviceId FROM Device 
      WHERE userId = ? 
      AND isOnline = 0 
      AND (lastSeen < ? OR lastSeen IS NULL)
    `).all(userId, sevenDaysAgo) as any[];

    let removed = 0;
    db.transaction(() => {
      for (const device of devicesToCleanup) {
        db.prepare('DELETE FROM SensorHistory WHERE deviceId = ?').run(device.id);
        db.prepare('DELETE FROM AuditLog WHERE deviceId = ?').run(device.id);
        db.prepare('DELETE FROM UserDeviceAccess WHERE deviceId = ?').run(device.id);
        db.prepare('DELETE FROM Device WHERE id = ?').run(device.id);
        removed++;
        
        logAudit({
          userId,
          username: req.user.name,
          action: 'FORCE_CLEAN_REMOVED_DEVICE',
          deviceId: device.id,
          deviceName: device.name,
          newValue: 'Device purged due to 7+ days inactivity'
        });
      }
    })();

    res.json({ success: true, removed, message: `Successfully removed ${removed} stale devices.` });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Error during force clean' });
  }
};

export const getTuyaStatus = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const account: any = db.prepare('SELECT id, accessId, region, lastSync FROM TuyaAccount WHERE userId = ?').get(userId);

    if (!account) {
      return res.json({ linked: false });
    }

    res.json({ linked: true, account });
  } catch (error) {
    res.status(500).json({ error: 'Server error retrieving Tuya status' });
  }
};
