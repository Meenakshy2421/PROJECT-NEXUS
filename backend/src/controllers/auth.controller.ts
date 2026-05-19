import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import crypto from 'crypto';
import { awardBadge, checkAndAwardBadges } from '../services/badge.service';
import { sendEmail } from '../services/email.service';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, homeName, inviteCode } = req.body;
    const JWT_SECRET = process.env.JWT_SECRET || 'secret';
    
    const requestedRole = role === 'MEMBER' ? 'MEMBER' : 'HOME_ADMIN';

    // Check if user exists
    const existingUser = db.prepare('SELECT id FROM User WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    let homeId = null;

    if (requestedRole === 'HOME_ADMIN') {
      if (!homeName) {
        return res.status(400).json({ error: 'Home name is required for HOME_ADMIN' });
      }
    } else if (requestedRole === 'MEMBER') {
      if (!inviteCode) {
        return res.status(400).json({ error: 'Invite code is required for MEMBER' });
      }
      const home: any = db.prepare('SELECT id FROM Home WHERE inviteCode = ?').get(inviteCode);
      if (!home) {
        return res.status(400).json({ error: 'Invalid invite code' });
      }
      homeId = home.id;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    const id = crypto.randomUUID();
    
    // Insert user
    db.prepare('INSERT INTO User (id, email, passwordHash, name, role, homeId) VALUES (?, ?, ?, ?, ?, ?)').run(
      id, email, passwordHash, name, requestedRole, homeId
    );

    // If HOME_ADMIN, create Home now that we have user ID and update user
    if (requestedRole === 'HOME_ADMIN') {
      homeId = crypto.randomUUID();
      db.prepare('INSERT INTO Home (id, name, adminId) VALUES (?, ?, ?)').run(
        homeId, homeName, id
      );
      db.prepare('UPDATE User SET homeId = ? WHERE id = ?').run(homeId, id);
    }

    const token = jwt.sign({ id, email, role: requestedRole, homeId }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ token, user: { id, email, name, role: requestedRole, homeId } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const JWT_SECRET = process.env.JWT_SECRET || 'secret';

    const user: any = db.prepare('SELECT * FROM User WHERE email = ?').get(email);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    if (user.expiresAt && new Date(user.expiresAt) < new Date()) {
      return res.status(403).json({ error: 'Guest access has expired' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, homeId: user.homeId }, JWT_SECRET, { expiresIn: '7d' });

    // Award badges on login
    awardBadge(user.id, 'first_login');
    checkAndAwardBadges(user.id);

    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role, homeId: user.homeId, expiresAt: user.expiresAt } });
  } catch (error) {
    res.status(500).json({ error: 'Server error during login' });
  }
};

export const getMe = async (req: any, res: Response) => {
  try {
    const user: any = db.prepare('SELECT id, email, name, role, homeId, expiresAt, createdAt FROM User WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    // Only HOME_ADMIN needs tuya integration checks typically, or keep it broad
    const tuya = db.prepare('SELECT id FROM TuyaAccount WHERE userId = ?').get(user.role === 'HOME_ADMIN' ? user.id : db.prepare('SELECT adminId FROM Home WHERE id = ?').get(user.homeId) ? (db.prepare('SELECT adminId FROM Home WHERE id = ?').get(user.homeId) as any).adminId : user.id);
    user.hasTuya = !!tuya;
    
    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error extracting user' });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user: any = db.prepare('SELECT id FROM User WHERE email = ?').get(email);
    
    // Security: avoid user enumeration by returning success message unconditionally
    if (!user) {
      return res.json({ success: true, message: 'If this email exists in our system, a reset link has been sent.' });
    }

    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry

    db.prepare('UPDATE User SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?').run(
      token, expiresAt.toISOString(), user.id
    );

    // Build standard, clean email text format requested
    const resetUrl = `http://localhost:5173/reset-password?token=${token}`;
    const emailSubject = 'Reset your Nexus password';
    const emailBody = `Hello,\n\nWe received a request to reset your password for your Nexus account.\n\nClick the link below to create a new password:\n\n${resetUrl}\n\nThis link will expire in 1 hour.\n\nIf you didn't request this, you can safely ignore this email.\n\n- The Nexus Team`;

    // Always log the reset URL to the terminal for local testing/debugging without SMTP
    console.log('\n--- PASSWORD RESET REQUEST ---');
    console.log(`Email: ${email}`);
    console.log(`Reset URL: ${resetUrl}`);
    console.log('------------------------------\n');

    // Dispatch the actual email using SMTP
    try {
      await sendEmail({
        to: email,
        subject: emailSubject,
        text: emailBody
      });
    } catch (err) {
      console.error('[SMTP] Background email dispatch failed:', err);
    }

    res.json({ 
      success: true, 
      message: 'If this email exists in our system, a reset link has been sent.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during forgot password.' });
  }
};

export const verifyResetToken = async (req: Request, res: Response) => {
  try {
    const token = req.query.token as string;
    if (!token) {
      return res.status(400).json({ valid: false, error: 'Token is required' });
    }

    const user: any = db.prepare('SELECT email, password_reset_expires FROM User WHERE password_reset_token = ?').get(token);
    
    if (!user) {
      return res.json({ valid: false });
    }

    if (new Date(user.password_reset_expires) < new Date()) {
      return res.json({ valid: false });
    }

    res.json({ valid: true, email: user.email });
  } catch (error) {
    console.error(error);
    res.status(500).json({ valid: false, error: 'Server error verifying token' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    
    // 1. Try to match as a password reset token
    let user: any = db.prepare('SELECT id, password_reset_expires FROM User WHERE password_reset_token = ?').get(token);
    let isPasswordReset = false;

    if (user) {
      isPasswordReset = true;
      if (new Date(user.password_reset_expires) < new Date()) {
        return res.status(400).json({ error: 'Password reset link has expired.' });
      }
    } else {
      // 2. Fallback: try to match as an invitation token
      user = db.prepare('SELECT id, resetExpires FROM User WHERE resetToken = ?').get(token);
      if (!user) {
        return res.status(400).json({ error: 'Invalid or expired token.' });
      }
      if (new Date(user.resetExpires) < new Date()) {
        return res.status(400).json({ error: 'Invitation token has expired.' });
      }
    }
    
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    if (isPasswordReset) {
      db.prepare('UPDATE User SET passwordHash = ?, password_reset_token = NULL, password_reset_expires = NULL WHERE id = ?').run(
        passwordHash, user.id
      );
    } else {
      db.prepare('UPDATE User SET passwordHash = ?, resetToken = NULL, resetExpires = NULL WHERE id = ?').run(
        passwordHash, user.id
      );
    }
    
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during password reset.' });
  }
};
