import { Request, Response } from 'express';
import { db } from '../config/database';
import { TuyaService } from '../services/tuya.service';
import { logAudit } from '../services/audit.service';
import { decrypt } from '../utils/crypto';
import { AutomationService } from '../services/automation.service';
import crypto from 'crypto';
import { exec } from 'child_process';
import dgram from 'dgram';
import { PairingService } from '../services/pairing.service';

export const getDevices = async (req: any, res: Response) => {
  try {
    const { id, role, homeId } = req.user;
    let devices;
    
    if (role === 'HOME_ADMIN' || role === 'MEMBER') {
      devices = db.prepare('SELECT * FROM Device WHERE homeId = ?').all(homeId);
    } else {
      devices = db.prepare(`
        SELECT d.* FROM Device d 
        JOIN UserDeviceAccess a ON d.id = a.deviceId 
        WHERE d.homeId = ? AND a.userId = ?
      `).all(homeId, id);
    }
    res.json({ devices });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve devices' });
  }
};

export const getDeviceById = async (req: any, res: Response) => {
  try {
    const { id, role, homeId } = req.user;
    const deviceId = req.params.id;
    let device;

    if (role === 'HOME_ADMIN' || role === 'MEMBER') {
      device = db.prepare('SELECT * FROM Device WHERE id = ? AND homeId = ?').get(deviceId, homeId);
    } else {
      device = db.prepare(`
        SELECT d.* FROM Device d 
        JOIN UserDeviceAccess a ON d.id = a.deviceId 
        WHERE d.id = ? AND d.homeId = ? AND a.userId = ?
      `).get(deviceId, homeId, id);
    }

    if (!device) return res.status(404).json({ error: 'Device not found' });
    res.json({ device });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve device' });
  }
};

export const updateDevice = async (req: any, res: Response) => {
  try {
    const { role } = req.user;
    if (role !== 'HOME_ADMIN') {
        return res.status(403).json({ error: 'Only admins can update device settings' });
    }

    const { name, roomId } = req.body;
    const { id } = req.params;

    if (name !== undefined && roomId !== undefined) {
      db.prepare('UPDATE Device SET name = ?, roomId = ? WHERE id = ?').run(name, roomId, id);
    } else if (name !== undefined) {
      db.prepare('UPDATE Device SET name = ? WHERE id = ?').run(name, id);
    } else if (roomId !== undefined) {
      db.prepare('UPDATE Device SET roomId = ? WHERE id = ?').run(roomId, id);
    }

    res.json({ success: true, message: 'Device updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update device' });
  }
};

export const controlDevice = async (req: any, res: Response) => {
  try {
    const { id: deviceId } = req.params;
    const { command, value } = req.body;
    const { id: userId, role, homeId } = req.user;

    // 1. Get device details and verify permissions
    let device: any;
    if (role === 'HOME_ADMIN' || role === 'MEMBER') {
        device = db.prepare('SELECT * FROM Device WHERE id = ? AND homeId = ?').get(deviceId, homeId);
    } else {
        device = db.prepare(`
            SELECT d.* FROM Device d 
            JOIN UserDeviceAccess a ON d.id = a.deviceId 
            WHERE d.id = ? AND d.homeId = ? AND a.userId = ? AND a.canControl = 1
        `).get(deviceId, homeId, userId);
    }

    if (!device) return res.status(404).json({ error: 'Device not found or access denied' });

    // 2. Get Tuya credentials using the device's original owner
    const account: any = db.prepare('SELECT accessId, accessSecret, region FROM TuyaAccount WHERE userId = ?').get(device.userId);
    if (!account) return res.status(400).json({ error: 'Tuya account not linked for this device' });

    // 3. Initialize Tuya Service
    const tuyaService = new TuyaService({
      accessId: account.accessId,
      accessSecret: decrypt(account.accessSecret),
      region: account.region
    });

    // 4. Send command to Tuya Cloud
    const tuyaCode = command === 'switch' ? 'switch_led' : command;
    
    // Parse value if it looks like a JSON object (for color/scene data)
    let finalValue = value;
    if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
      try {
        finalValue = JSON.parse(value);
      } catch (e) {
        finalValue = value;
      }
    }

    console.log(`[TUYA] Sending command to ${device.tuyaDeviceId}: ${tuyaCode} = ${JSON.stringify(finalValue)}`);
    await tuyaService.sendCommand(device.tuyaDeviceId, [{ code: tuyaCode, value: finalValue }]);

    // 5. Update Local DB State
    let currentState = {};
    try { currentState = JSON.parse(device.currentState || '{}'); } catch(e){}
    
    if (Array.isArray(currentState)) {
        const flat: any = {};
        currentState.forEach((s: any) => flat[s.code] = s.value);
        currentState = flat;
    }
    
    currentState = { ...currentState as object, [tuyaCode]: value };
    db.prepare('UPDATE Device SET currentState = ? WHERE id = ?').run(JSON.stringify(currentState), deviceId);

    // 6. Log Audit
    logAudit({
      userId: req.user?.id || 'unknown',
      username: req.user?.name || 'unknown',
      action: command,
      deviceId: device.id,
      deviceName: device.name,
      newValue: { [command]: value },
      ipAddress: req.ip
    });

    // 7. Trigger Automations
    AutomationService.evaluate(device.id, currentState, homeId);

    res.json({ success: true, currentState });
  } catch (error: any) {
    console.error('[TUYA CONTROL ERROR]', error.message);
    res.status(500).json({ error: error.message || 'Failed to control device' });
  }
};

export const getDeviceSummaryStats = async (req: any, res: Response) => {
  try {
    const { id, role, homeId } = req.user;
    let stats: any;

    if (role === 'HOME_ADMIN' || role === 'MEMBER') {
        stats = db.prepare('SELECT isOnline, COUNT(*) as count FROM Device WHERE homeId = ? GROUP BY isOnline').all(homeId);
    } else {
        stats = db.prepare(`
            SELECT d.isOnline, COUNT(*) as count FROM Device d 
            JOIN UserDeviceAccess a ON d.id = a.deviceId 
            WHERE d.homeId = ? AND a.userId = ? 
            GROUP BY d.isOnline
        `).all(homeId, id);
    }

    const summary = { online: 0, offline: 0 };
    stats.forEach((s: any) => {
      if (s.isOnline) summary.online = s.count;
      else summary.offline = s.count;
    });
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get stats' });
  }
};

export const getDeviceHistory = async (req: any, res: Response) => {
  try {
    const { id: deviceId } = req.params;
    const { limit = 100 } = req.query;

    const history = db.prepare('SELECT * FROM SensorHistory WHERE deviceId = ? ORDER BY timestamp DESC LIMIT ?')
      .all(deviceId, Number(limit));

    res.json({ history });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve device history' });
  }
};

export const getDeviceAnalytics = async (req: any, res: Response) => {
  try {
    const { id: deviceId } = req.params;
    const { range = 'day' } = req.query; // day, week, month

    let groupClause = "strftime('%Y-%m-%d %H:00:00', timestamp)";
    let filterClause = "datetime(timestamp) >= datetime('now', '-24 hours')";

    if (range === 'week') {
      groupClause = "strftime('%Y-%m-%d', timestamp)";
      filterClause = "datetime(timestamp) >= datetime('now', '-7 days')";
    } else if (range === 'month') {
      groupClause = "strftime('%Y-%m-%d', timestamp)";
      filterClause = "datetime(timestamp) >= datetime('now', '-30 days')";
    }

    const stats = db.prepare(`
      SELECT 
        ${groupClause} as period,
        AVG(CAST(json_extract(value, '$.va_temperature') as FLOAT)) as avgTemp,
        AVG(CAST(json_extract(value, '$.va_humidity') as FLOAT)) as avgHum
      FROM SensorHistory 
      WHERE deviceId = ? AND ${filterClause}
      GROUP BY period
      ORDER BY period ASC
    `).all(deviceId);

    res.json({ stats });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve analytics' });
  }
};

export const addDevice = async (req: any, res: Response) => {
  try {
    const { role, id: userId, homeId } = req.user;
    if (role !== 'HOME_ADMIN') {
      return res.status(403).json({ error: 'Only admins can add devices' });
    }
    
    const { name, type, tuyaDeviceId } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Name and type are required' });

    // If we have a real Tuya Device ID, we try to fetch its current state to verify
    let finalTuyaId = tuyaDeviceId;
    let initialState = '{}';
    let capabilities = '{}';

    if (tuyaDeviceId && !tuyaDeviceId.startsWith('mock_')) {
      try {
        const account: any = db.prepare('SELECT accessId, accessSecret, region FROM TuyaAccount WHERE userId = ?').get(userId);
        if (account) {
          const tuya = new TuyaService({
            accessId: account.accessId,
            accessSecret: decrypt(account.accessSecret),
            region: account.region
          });
          const deviceDetail = await tuya.getDeviceStatus(tuyaDeviceId);
          if (deviceDetail) {
            initialState = JSON.stringify(deviceDetail);
            // Optionally fetch functions/specs for capabilities
          }
        }
      } catch (e) {
        console.warn('[ADD DEVICE] Could not verify Tuya ID, adding anyway:', e);
      }
    } else {
      finalTuyaId = 'mock_' + Date.now() + Math.floor(Math.random() * 1000);
    }

    const deviceId = crypto.randomUUID();
    
    db.prepare(`
      INSERT INTO Device (id, tuyaDeviceId, name, displayName, type, userId, homeId, isOnline, currentState, capabilities, lastSeen)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, datetime('now'))
    `).run(deviceId, finalTuyaId, name, name, type, userId, homeId, initialState, capabilities);

    db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId, canControl) VALUES (?, ?, ?, 1)')
      .run(crypto.randomUUID(), userId, deviceId);

    res.json({ success: true, deviceId, name, type, tuyaDeviceId: finalTuyaId });
  } catch (error) {
    console.error('[ADD DEVICE ERROR]', error);
    res.status(500).json({ error: 'Failed to add device' });
  }
};

export const scanLocalNetwork = async (req: any, res: Response) => {
  try {
    const { id: userId, homeId } = req.user;
    const discovered = new Map<string, any>();

    // 1. ARP Scan for active IP/MAC on local network
    const arpPromise = new Promise((resolve) => {
      exec('arp -a', (err, stdout) => {
        if (!err && stdout) {
          const lines = stdout.split('\n');
          for (const line of lines) {
            const match = line.match(/(\d+\.\d+\.\d+\.\d+)\s+([0-9a-fA-F:-]+)/);
            if (match && match[1] && match[2]) {
              const ip = match[1];
              const mac = match[2].replace(/-/g, ':');
              if (ip !== '127.0.0.1' && !ip.startsWith('224.') && !ip.startsWith('239.') && ip !== '255.255.255.255') {
                discovered.set(mac, {
                  id: mac,
                  ip,
                  mac,
                  name: `Unidentified Device (${ip})`,
                  type: 'network_device',
                  source: 'local'
                });
              }
            }
          }
        }
        resolve(true);
      });
    });

    // 2. Tuya UDP & Multicast Listener (Port 6666 & 6667)
    const udpPromise = new Promise((resolve) => {
      const server = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      
      server.on('message', async (msg, rinfo) => {
        try {
          // Tuya Discovery Protocol Parser
          // Format: [Prefix(4)][Seq(4)][Cmd(4)][Len(4)][JSON...][CRC(4)][Suffix(4)]
          if (msg.length > 16 && msg.readUInt32BE(0) === 0x000055aa) {
            const dataLen = msg.readUInt32BE(12);
            const jsonData = msg.slice(16, 16 + dataLen).toString();
            
            try {
              const payload = JSON.parse(jsonData);
              const deviceId = payload.gwId || payload.devId;
              const ip = rinfo.address;
              
              if (deviceId) {
                // Try to find the real name from our database if it's already known
                const existingInDb: any = db.prepare('SELECT name, displayName, type FROM Device WHERE tuyaDeviceId = ?').get(deviceId);
                
                const deviceName = existingInDb?.displayName || existingInDb?.name || `Tuya Device (${ip})`;
                const deviceType = existingInDb?.type || 'tuya_smart_device';
                const isUnpaired = payload.token === false || !payload.ability;

                discovered.set(deviceId, {
                  id: deviceId,
                  ip: ip,
                  mac: payload.mac || 'Unknown',
                  name: deviceName,
                  type: deviceType,
                  source: 'local',
                  isNew: isUnpaired,
                  model: payload.productKey || 'Tuya Hardware'
                });
                
                console.log(`[UDP DISCOVERY] Found: ${deviceName} at ${ip} (${deviceId})`);
              }
            } catch (e) {
              // Payload might be encrypted (v3.3+) - still can get IP
              const address = rinfo.address;
              if (!discovered.has(address)) {
                discovered.set(address, {
                  id: address,
                  ip: address,
                  mac: 'Unknown',
                  name: `Encrypted Tuya Device (${address})`,
                  type: 'tuya_smart_device',
                  source: 'local',
                  isNew: false
                });
              }
            }
          }
        } catch (e) {}
      });

      server.on('error', () => resolve(true));
      
      try {
        server.bind(6666, () => {
          try {
            server.addMembership('224.0.0.1'); // Join Multicast group
            server.setBroadcast(true);
          } catch (e) {}
        });
      } catch (e) { resolve(true); }

      // Also try port 6667
      const server2 = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      try {
        server2.bind(6667);
        server2.on('message', (msg, rinfo) => {
           // Same logic for port 6667
           server.emit('message', msg, rinfo);
        });
      } catch (e) {}

      setTimeout(() => {
        try { server.close(); server2.close(); } catch(e){}
        resolve(true);
      }, 4000);
    });

    // 3. Tuya Cloud & Silent Discovery
    const cloudPromise = (async () => {
      try {
        const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);
        if (account) {
          const secret = decrypt(account.accessSecret);
          if (!secret) return;
          
          const regions: ('us' | 'eu' | 'cn' | 'in')[] = ['in', 'eu', 'us', 'cn'];
          let cloudDevices: any[] = [];
          let workingRegion = account.region;

          for (const region of regions) {
            try {
              console.log(`[SCAN] Probing cloud region: ${region}...`);
              const tuya = new TuyaService({
                accessId: account.accessId,
                accessSecret: secret,
                region: region
              });
              const devices = await tuya.getDevices(account.uid);
              if (devices && devices.length > 0) {
                cloudDevices = devices;
                workingRegion = region;
                console.log(`[SCAN] Found ${devices.length} devices in region: ${region}`);
                break; // Found them!
              }
            } catch (e) {}
          }
          
          if (cloudDevices.length > 0) {
            const existingTuyaIds = new Set(db.prepare('SELECT tuyaDeviceId FROM Device WHERE homeId = ?').all(homeId).map((d: any) => d.tuyaDeviceId));
            
            cloudDevices.forEach((cd: any) => {
              if (!existingTuyaIds.has(cd.id)) {
                discovered.set(cd.id, {
                  id: cd.id,
                  tuyaDeviceId: cd.id,
                  name: cd.name,
                  type: (cd.category && (cd.category.startsWith('dj') || cd.category.startsWith('dd'))) ? 'light' : 'sensor',
                  source: 'cloud',
                  isNew: true,
                  model: cd.product_name || 'Nearby Device',
                  ip: cd.ip || 'Cloud',
                  region: workingRegion
                });
              }
            });
          }
        }
      } catch (e) {
        console.warn('[SCAN] Cloud discovery issue:', e);
      }
    })();

    await Promise.all([arpPromise, udpPromise, cloudPromise]);

    const results = Array.from(discovered.values())
      .sort((a, b) => (b.source === 'cloud' ? 1 : -1)) // Prioritize cloud-discoverable devices
      .slice(0, 20);

    res.json({ success: true, devices: results });
  } catch (error) {
    console.error('[SCAN ERROR]', error);
    res.status(500).json({ error: 'Failed to scan network' });
  }
};

export const deleteDevice = async (req: any, res: Response) => {
  try {
    const { role, homeId, id: userId } = req.user;
    if (role !== 'HOME_ADMIN') {
      return res.status(403).json({ error: 'Only admins can remove devices' });
    }

    const { id: deviceId } = req.params;

    // Verify device belongs to this home
    const device: any = db.prepare('SELECT id, name, tuyaDeviceId FROM Device WHERE id = ? AND homeId = ?').get(deviceId, homeId);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    // LOCAL-ONLY DELETE: We remove from Nexus DB but keep it in Tuya Cloud/Smart Life app
    db.transaction(() => {
      db.prepare('DELETE FROM SensorHistory WHERE deviceId = ?').run(deviceId);
      db.prepare('DELETE FROM AuditLog WHERE deviceId = ?').run(deviceId);
      db.prepare('DELETE FROM UserDeviceAccess WHERE deviceId = ?').run(deviceId);
      db.prepare('DELETE FROM Automation WHERE triggerDeviceId = ? OR actionDeviceId = ?').run(deviceId, deviceId);
      db.prepare('DELETE FROM Schedule WHERE deviceId = ?').run(deviceId);
      db.prepare('DELETE FROM Device WHERE id = ?').run(deviceId);
    })();

    logAudit({
      userId,
      username: req.user.name,
      action: 'REMOVE_DEVICE_LOCAL',
      deviceId: deviceId,
      deviceName: device.name || 'Unknown',
      newValue: 'Device removed from Nexus dashboard. It remains paired in your Tuya/Smart Life app.'
    });

    res.json({ 
      success: true, 
      message: 'Device removed from your Nexus dashboard.',
      instruction: 'The device remains active in your Smart Life app.'
    });
  } catch (error: any) {
    console.error('[DELETE DEVICE ERROR]', error);
    res.status(500).json({ error: 'Failed to remove device' });
  }
};

export const startPairing = async (req: any, res: Response) => {
  try {
    const { id: userId, homeId } = req.user;
    const { ssid, password, type = 'EZ' } = req.body;

    if (!ssid || !password) {
      return res.status(400).json({ error: 'Wi-Fi SSID and Password are required for pairing' });
    }

    const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);
    if (!account) {
      return res.status(400).json({ error: 'Please link your Tuya account first' });
    }

    const tuya = new TuyaService({
      accessId: account.accessId,
      accessSecret: decrypt(account.accessSecret),
      region: account.region
    });

    // 1. Get Pairing Token from Tuya
    const tokenResult: any = await tuya.getPairingToken(homeId, type);
    if (!tokenResult || !tokenResult.success) {
      return res.status(500).json({ error: tokenResult?.msg || 'Failed to get pairing token from Tuya' });
    }

    const { token, expire_time } = tokenResult.result;

    // 2. Start SmartConfig Broadcast
    const pairingService = PairingService.getInstance();
    pairingService.startEZPairing(ssid, password, token);

    console.log(`[PAIRING] Starting ${type} pairing for SSID: ${ssid}, Token: ${token}`);
    
    res.json({ 
      success: true, 
      token, 
      expireIn: expire_time,
      message: 'Pairing mode started. Please put your device in pairing mode (blinking).'
    });

  } catch (error: any) {
    console.error('[PAIRING ERROR]', error);
    res.status(500).json({ error: 'Failed to start pairing process' });
  }
};

export const checkPairingStatus = async (req: any, res: Response) => {
  try {
    const { id: userId, homeId } = req.user;
    const { token } = req.params;

    const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);
    if (!account) return res.status(400).json({ error: 'Account not found' });

    const tuya = new TuyaService({
      accessId: account.accessId,
      accessSecret: decrypt(account.accessSecret),
      region: account.region
    });

    const status: any = await tuya.getPairingStatus(token);
    
    if (status && status.success && status.result && status.result.successDevices && status.result.successDevices.length > 0) {
      const newDevices = status.result.successDevices;
      
      for (const cd of newDevices) {
        const existing = db.prepare('SELECT id FROM Device WHERE tuyaDeviceId = ?').get(cd.id);
        if (!existing) {
           const deviceId = crypto.randomUUID();
           db.prepare(`
             INSERT INTO Device (id, tuyaDeviceId, name, displayName, type, userId, homeId, isOnline, currentState, capabilities, lastSeen)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, '{}', '{}', datetime('now'))
           `).run(deviceId, cd.id, cd.name, cd.name, cd.category === 'dj' ? 'light' : 'sensor', userId, homeId);
           
           db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId, canControl) VALUES (?, ?, ?, 1)')
             .run(crypto.randomUUID(), userId, deviceId);
        }
      }

      return res.json({ success: true, completed: true, devices: newDevices });
    }

    res.json({ success: true, completed: false });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check pairing status' });
  }
};

export const bindDeviceByQR = async (req: any, res: Response) => {
  try {
    const { id: userId, homeId } = req.user;
    const { qrCode } = req.body;

    if (!qrCode) return res.status(400).json({ error: 'QR Code or Device ID is required' });

    // Extract UUID from QR code URL if present
    let deviceId = qrCode.trim();
    try {
      if (qrCode.includes('http')) {
        const url = new URL(qrCode);
        const searchParams = url.searchParams;
        
        // Strategy A: Direct params
        deviceId = searchParams.get('uuid') 
                || searchParams.get('id') 
                || searchParams.get('deviceId') 
                || searchParams.get('token');

        // Strategy B: Encoded 'p' param (Tuya format)
        const pParam = searchParams.get('p');
        if (pParam) {
          try {
            const decoded = Buffer.from(pParam, 'base64').toString();
            const parsed = JSON.parse(decoded);
            deviceId = parsed.uuid || parsed.id || parsed.deviceId || deviceId || pParam;
          } catch {
            if (!deviceId) deviceId = pParam;
          }
        }

        // Strategy C: Path segments
        if (!deviceId) {
          const pathParts = url.pathname.split('/').filter(Boolean);
          const lastPart = pathParts[pathParts.length - 1];
          if (lastPart && lastPart.length > 10) deviceId = lastPart;
        }

        // Fallback to original if still nothing found
        if (!deviceId) deviceId = qrCode;
      }
    } catch (e) {
      // Not a valid URL, use as raw Device ID
    }

    const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);
    if (!account) return res.status(400).json({ error: 'Tuya account not linked. Go to Settings → Link Tuya Account first.' });

    const tuya = new TuyaService({
      accessId: account.accessId,
      accessSecret: decrypt(account.accessSecret),
      region: account.region
    });

    console.log(`[DEVICE ADD] Trying to find device: ${deviceId}`);

    // Strategy 1: Try to fetch device info directly (device already on account)
    let deviceInfo = null;
    try {
      deviceInfo = await tuya.getDeviceInfo(deviceId, account.uid);
    } catch (e: any) {
      console.warn(`[DEVICE ADD] Strategy 1 (Lookup) failed: ${e.message}. Proceeding to Strategy 2.`);
    }

    if (deviceInfo) {
      console.log(`[DEVICE ADD] Found device on cloud:`, deviceInfo.name, deviceInfo.id);
      
      // Check if already registered locally
      const existing: any = db.prepare('SELECT id FROM Device WHERE tuyaDeviceId = ?').get(deviceInfo.id);
      if (existing) {
        return res.json({ success: true, device: deviceInfo, message: 'Device already registered' });
      }

      // Register in local DB
      const localId = crypto.randomUUID();
      const deviceType = deviceInfo.category === 'dj' ? 'light' : 
                         deviceInfo.category === 'wsdcg' ? 'sensor' :
                         deviceInfo.category === 'mcs' ? 'sensor' :
                         deviceInfo.category === 'cz' ? 'switch' : 'sensor';
      
      db.prepare(`
        INSERT INTO Device (id, tuyaDeviceId, name, displayName, type, userId, homeId, isOnline, currentState, capabilities, lastSeen)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', '{}', datetime('now'))
      `).run(localId, deviceInfo.id, deviceInfo.name, deviceInfo.name, deviceType, userId, homeId, deviceInfo.online ? 1 : 0);

      db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId, canControl) VALUES (?, ?, ?, 1)')
        .run(crypto.randomUUID(), userId, localId);

      console.log(`[DEVICE ADD] Registered device locally: ${deviceInfo.name} (${deviceInfo.id})`);
      return res.json({ success: true, device: deviceInfo });
    }

    // Strategy 2: Try UUID binding (for devices not yet on account)
    console.log(`[DEVICE ADD] Device not found on cloud, trying UUID bind...`);
    try {
      const result: any = await tuya.bindDeviceByUUID(deviceId, homeId);
      if (result) {
        const localId = crypto.randomUUID();
        db.prepare(`
          INSERT INTO Device (id, tuyaDeviceId, name, displayName, type, userId, homeId, isOnline, currentState, capabilities, lastSeen)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, '{}', '{}', datetime('now'))
        `).run(localId, result.device_id || deviceId, result.name || 'New Device', result.name || 'New Device', 'sensor', userId, homeId);

        db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId, canControl) VALUES (?, ?, ?, 1)')
          .run(crypto.randomUUID(), userId, localId);

        return res.json({ success: true, device: result });
      }
    } catch (e: any) {
      console.error(`[DEVICE ADD] Strategy 2 (Bind) failed: ${e.message}`);
      throw new Error(`Device could not be found or bound. Technical Error: ${e.message}`);
    }

    res.status(400).json({ error: 'Device not found. Make sure the Device ID/UUID is correct and the device is in pairing mode or already on your SmartLife account.' });
  } catch (error: any) {
    console.error('[DEVICE ADD ERROR]', error);
    res.status(500).json({ error: error.message || 'Failed to add device' });
  }
};
