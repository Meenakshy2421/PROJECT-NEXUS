import { Request, Response } from 'express';
import { db } from '../config/database';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

// Get all members and guests for the Home Admin's home
export const getHomeUsers = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const users = db.prepare('SELECT id, email, name, role, expiresAt, createdAt FROM User WHERE homeId = ? AND role != ?').all(homeId, 'HOME_ADMIN');
    
    // Attach current device access
    const usersWithAccess = users.map((u: any) => {
      const access = db.prepare('SELECT deviceId FROM UserDeviceAccess WHERE userId = ?').all(u.id);
      return { ...u, allowedDevices: access.map((a: any) => a.deviceId) };
    });

    res.json({ users: usersWithAccess });
  } catch (error) {
    res.status(500).json({ error: 'Server error pulling home users' });
  }
};

// Generate Home Invite Code for Members
export const generateInviteCode = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const newCode = crypto.randomBytes(4).toString('hex').toUpperCase(); // 8 char code
    db.prepare('UPDATE Home SET inviteCode = ? WHERE id = ?').run(newCode, homeId);

    res.json({ inviteCode: newCode });
  } catch (error) {
    res.status(500).json({ error: 'Server error generating invite code' });
  }
};

export const getInviteCode = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const home: any = db.prepare('SELECT inviteCode FROM Home WHERE id = ?').get(homeId);
    res.json({ inviteCode: home?.inviteCode || null });
  } catch (error) {
    res.status(500).json({ error: 'Server error getting invite code' });
  }
};

// Update user permissions
export const updateUserPermissions = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { userId, allowedDevices } = req.body;
    
    // Verify target user belongs to this home
    const target: any = db.prepare('SELECT id FROM User WHERE id = ? AND homeId = ?').get(userId, homeId);
    if (!target) return res.status(404).json({ error: 'User not found in this home' });

    // Wipe old and insert new access
    db.prepare('DELETE FROM UserDeviceAccess WHERE userId = ?').run(userId);
    
    const insert = db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId) VALUES (?, ?, ?)');
    for (const deviceId of allowedDevices) {
      insert.run(crypto.randomUUID(), userId, deviceId);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error updating permissions' });
  }
};

// Create a guest link
export const createGuestLink = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { name, expiresHours, allowedDevices } = req.body;

    const guestId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + expiresHours * 60 * 60 * 1000).toISOString();
    
    // We create a dummy email and password for them
    const dummyEmail = `guest_${guestId.substring(0, 8)}@nexus.local`;
    const passwordHash = 'guest_no_login_required_hash'; // They log in via token only

    db.prepare('INSERT INTO User (id, email, passwordHash, name, role, homeId, expiresAt) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(guestId, dummyEmail, passwordHash, name || 'Guest User', 'GUEST', homeId, expiresAt);

    // Insert permissions
    const insert = db.prepare('INSERT INTO UserDeviceAccess (id, userId, deviceId) VALUES (?, ?, ?)');
    for (const deviceId of allowedDevices || []) {
      insert.run(crypto.randomUUID(), guestId, deviceId);
    }

    const JWT_SECRET = process.env.JWT_SECRET || 'secret';
    // Generate an auto-login token that essentially serves as their JWT
    const token = jwt.sign({ id: guestId, email: dummyEmail, role: 'GUEST', homeId }, JWT_SECRET, { expiresIn: `${expiresHours}h` });

    // The frontend should have a route like /guest-access?token=... that sets localStorage and redirects to Dashboard
    const guestLink = `${req.protocol}://${req.get('host')}/guest-access?token=${token}`; // Assuming frontend handles it or we return just the token

    res.json({ guestLink, token, expiresAt });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error creating guest link' });
  }
};

export const removeUser = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { userId } = req.params;
    
    db.prepare('DELETE FROM UserDeviceAccess WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM User WHERE id = ? AND homeId = ? AND role != ?').run(userId, homeId, 'HOME_ADMIN');

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error removing user' });
  }
};

export const getHomeSettings = (req: any, res: Response) => {
  try {
    const { homeId } = req.user;
    const home: any = db.prepare('SELECT id, name, privacyMode FROM Home WHERE id = ?').get(homeId);
    res.json({ settings: home });
  } catch (error) {
    res.status(500).json({ error: 'Server error getting home settings' });
  }
};

export const updateHomeSettings = (req: any, res: Response) => {
  try {
    const { homeId, role } = req.user;
    if (role !== 'HOME_ADMIN') return res.status(403).json({ error: 'Forbidden' });

    const { privacyMode, name } = req.body;
    
    if (name !== undefined) {
      db.prepare('UPDATE Home SET name = ? WHERE id = ?').run(name, homeId);
    }
    
    if (privacyMode !== undefined) {
      db.prepare('UPDATE Home SET privacyMode = ? WHERE id = ?').run(privacyMode ? 1 : 0, homeId);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error updating home settings' });
  }
};
