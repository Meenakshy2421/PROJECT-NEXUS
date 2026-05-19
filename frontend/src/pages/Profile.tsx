import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Settings, Cloud, LogOut, Shield, ShieldOff, Trophy, Lock, Unlock } from 'lucide-react';

interface Badge {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  earned: boolean;
  earnedAt: string | null;
}

const Profile = () => {
  const { user, logout } = useAuthStore();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const [hasTuyaConnected, setHasTuyaConnected] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [badgeStats, setBadgeStats] = useState({ earned: 0, total: 0, percentage: 0 });
  const [showAllBadges, setShowAllBadges] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [cleanLoading, setCleanLoading] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);

  useEffect(() => {
    // Check tuya status
    api.get('/auth/me').then(res => {
      if (res.data.user.hasTuya) setHasTuyaConnected(true);
    }).catch(() => {});

    // Load home settings (privacy mode)
    if (user?.role === 'HOME_ADMIN') {
      api.get('/homes/settings').then(res => {
        setPrivacyMode(!!res.data.settings?.privacyMode);
      }).catch(() => {});
    }

    // Load badges
    api.get('/badges').then(res => {
      setBadges(res.data.badges);
      setBadgeStats({ earned: res.data.earned, total: res.data.total, percentage: res.data.percentage });
    }).catch(() => {});

    // Get Tuya status for last sync time
    api.get('/tuya/status').then(res => {
      if (res.data.linked) {
        setLastSync(res.data.account.lastSync);
      }
    }).catch(() => {});
  }, []);

  const handleUnlink = async () => {
    if (!confirm('Are you sure you want to unlink your Tuya account? This will remove all synced devices.')) return;
    try {
      await api.delete('/tuya/unlink');
      setHasTuyaConnected(false);
      alert('Tuya account unlinked successfully');
    } catch (e) {
      alert('Failed to unlink');
    }
  };

  const togglePrivacyMode = async () => {
    setPrivacyLoading(true);
    try {
      await api.put('/homes/settings', { privacyMode: !privacyMode });
      setPrivacyMode(!privacyMode);
    } catch (e) {
      alert('Failed to update privacy mode');
    } finally {
      setPrivacyLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncLoading(true);
    try {
      const res = await api.post('/tuya/sync');
      alert(res.data.message || 'Sync successful');
      setLastSync(new Date().toISOString());
    } catch (e: any) {
      alert(e.response?.data?.error || 'Sync failed');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleForceClean = async () => {
    if (!confirm('Force Clean will permanently remove devices that have been offline for more than 7 days. Continue?')) return;
    setCleanLoading(true);
    try {
      const res = await api.post('/tuya/force-clean');
      alert(res.data.message || 'Force clean successful');
    } catch (e: any) {
      alert(e.response?.data?.error || 'Force clean failed');
    } finally {
      setCleanLoading(false);
    }
  };

  const earnedBadges = badges.filter(b => b.earned);
  const unearnedBadges = badges.filter(b => !b.earned);
  const displayBadges = showAllBadges ? badges : earnedBadges.slice(0, 6);

  const categoryColors: Record<string, string> = {
    milestone: 'from-amber-500 to-yellow-500',
    devices: 'from-cyan-500 to-blue-500',
    automation: 'from-purple-500 to-violet-500',
    social: 'from-pink-500 to-rose-500',
    organization: 'from-emerald-500 to-green-500',
    fun: 'from-orange-500 to-red-500',
    security: 'from-slate-500 to-gray-600',
    general: 'from-gray-500 to-gray-600',
  };

  return (
    <div className="p-4 md:p-12 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-tr from-cyan-500 to-blue-500 rounded-full flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-cyan-500/30">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">{user?.name}</h1>
              <p className="text-gray-500">{user?.email}</p>
              {badgeStats.earned > 0 && (
                <div className="flex items-center gap-2 mt-1">
                  <Trophy size={14} className="text-amber-500" />
                  <span className="text-sm text-amber-400 font-medium">
                    {badgeStats.earned}/{badgeStats.total} Achievements
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Settings label */}
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-gray-400">
            <Settings size={16} />
            <span className="text-sm font-medium">Settings</span>
          </div>
        </header>

        {/* Privacy Mode Card - Admin Only */}
        {user?.role === 'HOME_ADMIN' && (
          <div className={`relative overflow-hidden rounded-2xl border transition-all duration-500 ${
            privacyMode 
              ? 'bg-emerald-950/30 border-emerald-500/30 shadow-lg shadow-emerald-500/10' 
              : 'bg-gray-900/60 border-white/10'
          }`}>
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl transition-all duration-300 ${
                  privacyMode 
                    ? 'bg-emerald-900/40 text-emerald-400' 
                    : 'bg-white/5 text-gray-500'
                }`}>
                  {privacyMode ? <Shield size={28} /> : <ShieldOff size={28} />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    Privacy Mode
                    {privacyMode && (
                      <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-900/50 text-emerald-400 rounded-full border border-emerald-500/30">
                        Active
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-gray-500 mt-0.5 max-w-md">
                    {privacyMode 
                      ? 'Activity logging is paused. No actions are being recorded in the timeline.' 
                      : 'When enabled, all activity logging to the timeline will be paused for your entire home.'}
                  </p>
                </div>
              </div>
              <button 
                onClick={togglePrivacyMode}
                disabled={privacyLoading}
                className={`relative w-16 h-8 rounded-full transition-all duration-300 ${
                  privacyMode 
                    ? 'bg-emerald-500 shadow-inner shadow-emerald-600' 
                    : 'bg-white/10'
                } ${privacyLoading ? 'opacity-50 cursor-wait' : 'cursor-pointer'}`}
              >
                <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-all duration-300 ${
                  privacyMode ? 'left-9' : 'left-1'
                }`}>
                  {privacyMode 
                    ? <Lock size={12} className="text-emerald-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                    : <Unlock size={12} className="text-gray-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  }
                </div>
              </button>
            </div>
            {privacyMode && (
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl -z-0 animate-pulse"></div>
            )}
          </div>
        )}

        {/* Tuya Cloud Section */}
        {user?.role === 'HOME_ADMIN' && (
          <div className="bg-gray-900/60 backdrop-blur-xl p-8 rounded-2xl border border-white/10 transition-all duration-300 hover:border-cyan-500/20">
            <div className="flex items-start gap-4 mb-6">
              <div className={`p-3 rounded-xl ${hasTuyaConnected ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/5 text-gray-500'}`}>
                <Cloud size={28} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-1">Tuya Cloud Connection</h3>
                <p className="text-gray-500 text-sm">
                  {hasTuyaConnected ? "Your Tuya account is actively linked to Nexus." : "Link your Tuya Developer account to sync devices instantly."}
                </p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3 pt-4 border-t border-white/5">
              <button 
                onClick={() => navigate('/tuya-link')}
                className={`px-5 py-2.5 rounded-xl font-medium transition-all text-sm ${hasTuyaConnected ? 'bg-white/5 text-cyan-400 border border-cyan-500/20 hover:bg-white/10' : 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-md hover:-translate-y-0.5 hover:shadow-cyan-500/20'}`}
              >
                {hasTuyaConnected ? "Update Credentials" : "Link Tuya Account"}
              </button>
              
              {hasTuyaConnected && (
                <>
                  <button 
                    onClick={handleSync}
                    disabled={syncLoading}
                    className="px-5 py-2.5 bg-cyan-500 text-white hover:bg-cyan-600 disabled:opacity-50 rounded-xl transition-all font-medium text-sm shadow-md shadow-cyan-500/20 flex items-center gap-2"
                  >
                    {syncLoading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Cloud size={16} />
                    )}
                    Sync Devices
                  </button>

                  <button 
                    onClick={handleForceClean}
                    disabled={cleanLoading}
                    title="Removes devices offline for >7 days"
                    className="px-5 py-2.5 bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 rounded-xl transition-all font-medium text-sm shadow-md shadow-amber-500/20"
                  >
                    {cleanLoading ? "Cleaning..." : "Force Clean"}
                  </button>

                  <button 
                    onClick={handleUnlink}
                    className="px-5 py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl transition-all font-medium text-sm border border-red-500/20"
                  >
                    Unlink
                  </button>
                </>
              )}
            </div>
            {hasTuyaConnected && lastSync && (
              <p className="mt-4 text-xs text-gray-600">
                Last cloud sync: {new Date(lastSync).toLocaleString()}
              </p>
            )}
          </div>
        )}

        {/* Achievement Badges Section */}
        <div className="bg-gray-900/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
          <div className="p-6 border-b border-white/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/20 rounded-xl">
                  <Trophy size={24} className="text-amber-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Achievements</h3>
                  <p className="text-sm text-gray-500">
                    {badgeStats.earned} of {badgeStats.total} unlocked
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${badgeStats.percentage}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-amber-400">{badgeStats.percentage}%</span>
              </div>
            </div>
          </div>

          <div className="p-6">
            {badges.length === 0 ? (
              <p className="text-center text-gray-600 py-8">Loading achievements...</p>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {(showAllBadges ? badges : earnedBadges.length > 0 ? earnedBadges.slice(0, 6) : unearnedBadges.slice(0, 6)).map(badge => (
                    <div 
                      key={badge.id}
                      className={`relative group rounded-xl p-4 border transition-all duration-300 ${
                        badge.earned 
                          ? 'bg-white/5 border-white/10 hover:border-white/20 hover:-translate-y-0.5' 
                          : 'bg-black/20 border-white/5 opacity-40 hover:opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`text-3xl ${badge.earned ? '' : 'grayscale'} transition-all`}>
                          {badge.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className={`font-bold text-sm truncate ${badge.earned ? 'text-white' : 'text-gray-600'}`}>
                            {badge.name}
                          </h4>
                          <p className={`text-xs mt-0.5 ${badge.earned ? 'text-gray-500' : 'text-gray-700'}`}>
                            {badge.description}
                          </p>
                          {badge.earned && badge.earnedAt && (
                            <p className="text-xs text-amber-400 mt-1 font-medium">
                              ✓ Earned
                            </p>
                          )}
                        </div>
                      </div>
                      {badge.earned && (
                        <div className={`absolute top-2 right-2 w-2 h-2 rounded-full bg-gradient-to-r ${categoryColors[badge.category] || categoryColors.general}`}></div>
                      )}
                    </div>
                  ))}
                </div>

                {badges.length > 6 && (
                  <button 
                    onClick={() => setShowAllBadges(!showAllBadges)}
                    className="w-full mt-4 py-3 text-sm font-medium text-gray-500 hover:text-gray-300 border border-white/5 rounded-xl hover:bg-white/5 transition-all"
                  >
                    {showAllBadges ? 'Show Less' : `View All ${badgeStats.total} Achievements`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="pt-4 flex justify-center">
          <button onClick={logout} className="flex items-center gap-2 px-6 py-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl border border-red-500/20 transition-all font-medium">
            <LogOut size={18} /> Sign Out of Nexus
          </button>
        </div>
      </div>
    </div>
  );
};
export default Profile;
