import { Request, Response } from 'express';
import { db } from '../config/database';
import bcrypt from 'bcryptjs';

export const getProfile = async (req: any, res: Response) => {
  try {
    const user = db.prepare('SELECT id, email, name, role, createdAt FROM User WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Server error retrieving profile' });
  }
};

export const updateProfile = async (req: any, res: Response) => {
  try {
    const { name, email, password } = req.body;
    const userId = req.user.id;

    if (password) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      db.prepare('UPDATE User SET name = ?, email = ?, passwordHash = ? WHERE id = ?').run(name, email, passwordHash, userId);
    } else {
      db.prepare('UPDATE User SET name = ?, email = ? WHERE id = ?').run(name, email, userId);
    }

    const updatedUser = db.prepare('SELECT id, email, name, role FROM User WHERE id = ?').get(userId);
    res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (error) {
    res.status(500).json({ error: 'Server error updating profile' });
  }
};

export const getAllUsers = async (req: any, res: Response) => {
  try {
    const users = db.prepare('SELECT id, email, name, role, createdAt FROM User').all();
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching all users' });
  }
};

export const updateUserRole = async (req: any, res: Response) => {
  try {
    const { role } = req.body;
    db.prepare('UPDATE User SET role = ? WHERE id = ?').run(role, req.params.id);
    res.json({ success: true, message: 'User role updated' });
  } catch (error) {
    res.status(500).json({ error: 'Server error updating user role' });
  }
};

export const deleteUser = async (req: any, res: Response) => {
  try {
    db.prepare('DELETE FROM User WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error deleting user' });
  }
};
