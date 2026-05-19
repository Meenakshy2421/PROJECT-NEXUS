import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import { db, initDatabase } from './config/database';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import tuyaRoutes from './routes/tuya.routes';
import deviceRoutes from './routes/device.routes';
import roomRoutes from './routes/room.routes';
import auditRoutes from './routes/audit.routes';
import sceneRoutes from './routes/scene.routes';
import scheduleRoutes from './routes/schedule.routes';
import adminRoutes from './routes/admin.routes';
import homeRoutes from './routes/home.routes';
import automationRoutes from './routes/automation.routes';
import badgeRoutes from './routes/badge.routes';
import sensorRoutes from './routes/sensor.routes';
import superAdminRoutes from './routes/super-admin.routes';
import { reloadSchedules } from './services/schedule.service';
import { seedBadges } from './services/badge.service';
import { initSensorPolling } from './services/sensor-polling.service';

const app = express();
const PORT = process.env.PORT || 3001;

const server = http.createServer(app);
export const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());

// Global logger
app.use((req, res, next) => {
  console.log(`[HTTP] ${req.method} ${req.url}`);
  if ((req as any).user) {
    console.log(`[AUTH] User: ${(req as any).user.id}`);
  }
  next();
});

// Initialize Database structure
initDatabase();

// Seed achievement badges
seedBadges();

app.use('/api/admin', adminRoutes);

// Boot scheduled jobs
reloadSchedules();
initSensorPolling();

// Basic health check
app.get('/api/health', (req: any, res: any) => {
  res.json({ status: 'Nexus Core is ONLINE - VERSION 2' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tuya', tuyaRoutes);
app.get('/api/test-devices', (req: any, res: any) => {
  res.json({ devices: [{ id: 'test-bulb', name: 'NEXUS-RECOVERY-BULB', type: 'dj', isOnline: 1 }] });
});
console.log('[DEBUG] Registering /api/devices route');
app.use('/api/devices', deviceRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/activity', auditRoutes);
app.use('/api/homes', homeRoutes);
app.use('/api/automations', automationRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api/super-admin', superAdminRoutes);

io.on('connection', (socket) => {
  console.log('A client connected via WebSocket:', socket.id);

  // Users can join a room via their JWT user ID to get direct stream updates
  socket.on('join_user_stream', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`Socket ${socket.id} joined user_${userId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server is running with WebSockets on port ${PORT}`);
});
