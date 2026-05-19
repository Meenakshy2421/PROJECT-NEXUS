import { db } from './config/database';
import crypto from 'crypto';

function run() {
  console.log('[DEBUG] Testing Family and Guest Data operations');
  
  // 1. Find a HOME_ADMIN
  const admin: any = db.prepare("SELECT * FROM User WHERE role = 'HOME_ADMIN' LIMIT 1").get();
  if (!admin) {
    console.log('[DEBUG] No Home Admin found. Cannot test.');
    return;
  }
  console.log(`[DEBUG] Found Home Admin: ${admin.email} (HomeID: ${admin.homeId})`);

  // 2. Fetch users
  const users = db.prepare('SELECT id, email, role FROM User WHERE homeId = ?').all(admin.homeId);
  console.log('[DEBUG] Users in home:', users.length);

  // 3. Generate Invite Code
  const newCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  try {
     db.prepare('UPDATE Home SET inviteCode = ? WHERE id = ?').run(newCode, admin.homeId);
     console.log('[DEBUG] Invite Code correctly generated:', newCode);
  } catch(e: any) {
     console.log('[DEBUG] Error generating invite code:', e.message);
  }

  // 4. Create Guest Link
  const guestId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const dummyEmail = `guest_${guestId.substring(0, 8)}@nexus.local`;
  
  // Get a device to add
  const device: any = db.prepare('SELECT id FROM Device LIMIT 1').get();
  
  console.log(`[DEBUG] Simulating guest creation... GuestID: ${guestId}, DeviceID: ${device?.id}`);
  
  db.transaction(() => {
    try {
        db.prepare('INSERT INTO User (id, email, passwordHash, name, role, homeId, expiresAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(guestId, dummyEmail, 'hash', 'Test Guest', 'GUEST', admin.homeId, expiresAt);
        
        if (device) {
           db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId) VALUES (?, ?, ?)')
             .run(crypto.randomUUID(), guestId, device.id);
           console.log('[DEBUG] Inserted UserDeviceAccess without foreign key error!');
        }
    } catch(e: any) {
        console.log('[DEBUG] Error creating guest:', e.message);
    }
  })();
}

run();
