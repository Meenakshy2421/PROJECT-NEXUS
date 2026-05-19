import { db } from '../config/database';
import crypto from 'crypto';

// Predefined badge definitions
const BADGE_DEFINITIONS = [
  { key: 'first_login', name: 'Welcome Home', description: 'Logged in for the first time', icon: '🏠', category: 'milestone', threshold: 1 },
  { key: 'device_master_5', name: 'Device Collector', description: 'Connected 5 smart devices', icon: '📱', category: 'devices', threshold: 5 },
  { key: 'device_master_10', name: 'Smart Home Pro', description: 'Connected 10 smart devices', icon: '🏆', category: 'devices', threshold: 10 },
  { key: 'scene_creator', name: 'Scene Director', description: 'Created your first scene', icon: '🎬', category: 'automation', threshold: 1 },
  { key: 'scene_master_5', name: 'Scene Master', description: 'Created 5 scenes', icon: '🎭', category: 'automation', threshold: 5 },
  { key: 'schedule_creator', name: 'Time Keeper', description: 'Created your first schedule', icon: '⏰', category: 'automation', threshold: 1 },
  { key: 'automation_creator', name: 'Automator', description: 'Created your first automation', icon: '⚡', category: 'automation', threshold: 1 },
  { key: 'family_host', name: 'Family Hub', description: 'Invited a family member to your home', icon: '👨‍👩‍👧‍👦', category: 'social', threshold: 1 },
  { key: 'guest_host', name: 'Gracious Host', description: 'Created your first guest pass', icon: '🎫', category: 'social', threshold: 1 },
  { key: 'room_decorator', name: 'Room Designer', description: 'Created 3 rooms', icon: '🏡', category: 'organization', threshold: 3 },
  { key: 'night_owl', name: 'Night Owl', description: 'Controlled a device after midnight', icon: '🦉', category: 'fun', threshold: 1 },
  { key: 'early_bird', name: 'Early Bird', description: 'Controlled a device before 6 AM', icon: '🐦', category: 'fun', threshold: 1 },
  { key: 'power_user_100', name: 'Power User', description: 'Performed 100 device actions', icon: '💪', category: 'milestone', threshold: 100 },
  { key: 'tuya_linked', name: 'Cloud Connected', description: 'Linked your Tuya cloud account', icon: '☁️', category: 'milestone', threshold: 1 },
  { key: 'privacy_guardian', name: 'Privacy Guardian', description: 'Enabled Privacy Mode', icon: '🛡️', category: 'security', threshold: 1 },
];

// Seed badges into DB
export const seedBadges = () => {
  const insert = db.prepare('INSERT OR IGNORE INTO Badge (id, key, name, description, icon, category, threshold) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (const badge of BADGE_DEFINITIONS) {
    insert.run(crypto.randomUUID(), badge.key, badge.name, badge.description, badge.icon, badge.category, badge.threshold);
  }
};

// Award a badge to a user (idempotent)
export const awardBadge = (userId: string, badgeKey: string): boolean => {
  try {
    const badge: any = db.prepare('SELECT id FROM Badge WHERE key = ?').get(badgeKey);
    if (!badge) return false;

    // Check if already awarded
    const existing = db.prepare('SELECT id FROM UserBadge WHERE userId = ? AND badgeId = ?').get(userId, badge.id);
    if (existing) return false;

    db.prepare('INSERT INTO UserBadge (id, userId, badgeId) VALUES (?, ?, ?)').run(crypto.randomUUID(), userId, badge.id);
    console.log(`[BADGE] Awarded "${badgeKey}" to user ${userId}`);
    return true;
  } catch (error) {
    console.error('Failed to award badge:', error);
    return false;
  }
};

// Get all badges for a user (earned + unearned)
export const getUserBadges = (userId: string) => {
  const allBadges: any[] = db.prepare('SELECT * FROM Badge ORDER BY category, name').all();
  const earned: any[] = db.prepare('SELECT badgeId, earnedAt FROM UserBadge WHERE userId = ?').all(userId);
  const earnedMap = new Map(earned.map((e: any) => [e.badgeId, e.earnedAt]));

  return allBadges.map(b => ({
    ...b,
    earned: earnedMap.has(b.id),
    earnedAt: earnedMap.get(b.id) || null,
  }));
};

// Check and award badges based on current user state
export const checkAndAwardBadges = (userId: string) => {
  try {
    // Device count badges
    const deviceCount: any = db.prepare('SELECT COUNT(*) as count FROM Device WHERE userId = ?').get(userId);
    if (deviceCount?.count >= 5) awardBadge(userId, 'device_master_5');
    if (deviceCount?.count >= 10) awardBadge(userId, 'device_master_10');

    // Scene count badges  
    const sceneCount: any = db.prepare('SELECT COUNT(*) as count FROM Scene WHERE userId = ?').get(userId);
    if (sceneCount?.count >= 1) awardBadge(userId, 'scene_creator');
    if (sceneCount?.count >= 5) awardBadge(userId, 'scene_master_5');

    // Schedule badges
    const scheduleCount: any = db.prepare('SELECT COUNT(*) as count FROM Schedule WHERE userId = ?').get(userId);
    if (scheduleCount?.count >= 1) awardBadge(userId, 'schedule_creator');

    // Automation badges
    const automationCount: any = db.prepare('SELECT COUNT(*) as count FROM Automation WHERE userId = ?').get(userId);
    if (automationCount?.count >= 1) awardBadge(userId, 'automation_creator');

    // Room badges
    const roomCount: any = db.prepare('SELECT COUNT(*) as count FROM Room WHERE userId = ?').get(userId);
    if (roomCount?.count >= 3) awardBadge(userId, 'room_decorator');

    // Tuya linked
    const tuyaAccount: any = db.prepare('SELECT id FROM TuyaAccount WHERE userId = ?').get(userId);
    if (tuyaAccount) awardBadge(userId, 'tuya_linked');

    // Family member badges (check if user has invited anyone)
    const memberCount: any = db.prepare("SELECT COUNT(*) as count FROM User WHERE homeId = (SELECT homeId FROM User WHERE id = ?) AND role = 'MEMBER' AND id != ?").get(userId, userId);
    if (memberCount?.count >= 1) awardBadge(userId, 'family_host');

    // Guest pass badge
    const guestCount: any = db.prepare("SELECT COUNT(*) as count FROM User WHERE homeId = (SELECT homeId FROM User WHERE id = ?) AND role = 'GUEST'").get(userId);
    if (guestCount?.count >= 1) awardBadge(userId, 'guest_host');

    // Audit log count badges
    const auditCount: any = db.prepare('SELECT COUNT(*) as count FROM AuditLog WHERE userId = ?').get(userId);
    if (auditCount?.count >= 100) awardBadge(userId, 'power_user_100');

    // Privacy mode badge
    const home: any = db.prepare('SELECT privacyMode FROM Home h JOIN User u ON h.id = u.homeId WHERE u.id = ?').get(userId);
    if (home?.privacyMode) awardBadge(userId, 'privacy_guardian');

    // Time-based badges (check last audit log time)
    const lastAction: any = db.prepare('SELECT timestamp FROM AuditLog WHERE userId = ? ORDER BY timestamp DESC LIMIT 1').get(userId);
    if (lastAction?.timestamp) {
      const hour = new Date(lastAction.timestamp).getHours();
      if (hour >= 0 && hour < 5) awardBadge(userId, 'night_owl');
      if (hour >= 4 && hour < 6) awardBadge(userId, 'early_bird');
    }
  } catch (error) {
    console.error('Badge check failed:', error);
  }
};
