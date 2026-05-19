import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { 
  Users, Home as HomeIcon, Zap, AlertTriangle, 
  Clock, Activity, Plus, UserPlus, Settings, 
  FileText, Database, TrendingUp, ChevronRight,
  ShieldCheck, Globe, Server, Search, Filter,
  MoreVertical, Power, Shield, UserX, Trash2,
  RefreshCw, Check, AlertCircle, Save, Key,
  Mail, Layout, Lock, Download, ExternalLink,
  Calendar, ArrowUpRight, ArrowDownRight,
  UserCheck, ShieldAlert, Award, User
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, AreaChart, Area,
  BarChart, Bar, Legend
} from 'recharts';

// --- Types ---

interface StatCardProps {
  label: string;
  value: string | number;
  trend: number;
  icon: React.ReactNode;
  onClick?: () => void;
}

interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  homeId: string;
  homeName: string;
  activityCount: number;
  expiresAt: string | null;
  createdAt: string;
}

interface HomeRecord {
  id: string;
  name: string;
  adminName: string;
  adminEmail: string;
  deviceCount: number;
  userCount: number;
  createdAt: string;
  status?: 'ACTIVE' | 'SUSPENDED';
}

interface SystemLog {
  id: string;
  username: string;
  action: string;
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  timestamp: string;
  deviceName?: string;
}

interface Achievement {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  threshold: number;
  progress?: number;
}

// --- Components ---

const StatCard: React.FC<StatCardProps> = ({ label, value, trend, icon, onClick }) => (
  <div 
    onClick={onClick}
    className="bg-gray-900/40 border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden group cursor-pointer hover:border-white/10 transition-all active:scale-95"
  >
    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-white/10 transition-all" />
    <div className="flex justify-between items-start mb-4 relative z-10">
      <div className="p-3 bg-white/5 rounded-2xl">{icon}</div>
      <div className={`flex items-center gap-1 text-xs font-black ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
        {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        {Math.abs(trend)}%
      </div>
    </div>
    <div className="text-sm font-bold text-gray-500 mb-1 relative z-10">{label}</div>
    <div className="text-4xl font-black tracking-tighter relative z-10 animate-in fade-in zoom-in duration-500">{value}</div>
  </div>
);

const SuperAdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'COMMAND' | 'PROPERTIES' | 'DIRECTORY' | 'INFRA' | 'TIMELINE' | 'PROFILE'>('COMMAND');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [growthData, setGrowthData] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [homes, setHomes] = useState<HomeRecord[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  // Form State
  const [newHome, setNewHome] = useState({ name: '', adminEmail: '', timezone: 'UTC +0:00', limit: 50 });

  // Modals / Selection
  const [showCreateHome, setShowCreateHome] = useState(false);
  const [invitationLink, setInvitationLink] = useState<string | null>(null);

  useEffect(() => {
    fetchAllData();
  }, [activeTab]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'COMMAND') {
        const [s, g, h] = await Promise.all([
          api.get('/admin/stats/summary'),
          api.get('/admin/stats/growth?days=30'),
          api.get('/admin/stats/health')
        ]);
        setStats(s.data.stats);
        setGrowthData(g.data.stats);
        setHealth(h.data.health);
      } else if (activeTab === 'PROPERTIES') {
        const res = await api.get('/admin/homes');
        setHomes(res.data.homes);
      } else if (activeTab === 'DIRECTORY') {
        const res = await api.get('/admin/users');
        setUsers(res.data.users);
      } else if (activeTab === 'INFRA') {
        const res = await api.get('/admin/settings');
        setSettings(res.data.settings);
      } else if (activeTab === 'TIMELINE') {
        const res = await api.get('/admin/logs');
        setLogs(res.data.logs);
      } else if (activeTab === 'PROFILE') {
        const res = await api.get('/admin/achievements');
        setAchievements(res.data.achievements);
      }
    } catch (e) {
      console.error('Data sync failed', e);
    } finally {
      setLoading(false);
    }
  };

  // --- Actions ---

  const handleBackup = async () => {
    setIsRefreshing(true);
    try {
      const res = await api.post('/admin/backup');
      alert(res.data.message);
    } catch (e) {
      alert('Backup failed');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreateHome = async () => {
    if (!newHome.name || !newHome.adminEmail) {
      alert('Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/admin/homes', newHome);
      setShowCreateHome(false);
      setNewHome({ name: '', adminEmail: '', timezone: 'UTC +0:00', limit: 50 });
      fetchAllData();
      if (res.data.inviteLink) {
        setInvitationLink(res.data.inviteLink);
      } else {
        alert(res.data.message);
      }
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to provision property.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHome = async (id: string) => {
    if (!confirm('Are you sure you want to PERMANENTLY delete this home?')) return;
    try {
      await api.delete(`/admin/homes/${id}`);
      setHomes(homes.filter(h => h.id !== id));
      alert('Home deleted successfully.');
    } catch (e) {
      alert('Failed to delete home.');
    }
  };

  const handleSuspendUser = async (user: UserRecord) => {
    const isSuspended = user.expiresAt && new Date(user.expiresAt) < new Date();
    const action = isSuspended ? 'ACTIVATE' : 'SUSPENDED';
    try {
      await api.patch(`/admin/users/${user.id}/suspend`, { status: action });
      setUsers(users.map(u => u.id === user.id ? { ...u, expiresAt: action === 'SUSPENDED' ? '1970-01-01' : null } : u));
    } catch (e) {
      alert('Failed to update user status.');
    }
  };

  const handleImpersonate = async (id: string) => {
    try {
      const res = await api.post(`/admin/users/${id}/impersonate`);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      window.location.href = '/dashboard';
    } catch (e) {
      alert('Impersonation failed.');
    }
  };

  const handleSaveSettings = async (updatedSettings: any[]) => {
    try {
      setIsRefreshing(true);
      await api.put('/admin/settings', { settings: updatedSettings });
      setSettings(settings.map(s => {
        const found = updatedSettings.find(us => us.key === s.key);
        return found ? { ...s, value: found.value } : s;
      }));
      alert('Settings updated successfully.');
    } catch (e) {
      alert('Failed to save settings.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleProtocol = (key: string) => {
    const current = settings.find(s => s.key === key)?.value === 'true';
    handleSaveSettings([{ key, value: (!current).toString() }]);
  };

  const handleExportLogs = async () => {
    try {
      const response = await api.get('/admin/logs/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'system_logs.csv');
      document.body.appendChild(link);
      link.click();
    } catch (e) {
      alert('Export failed.');
    }
  };

  const handleTestEmail = async () => {
    try {
      setIsRefreshing(true);
      const res = await api.post('/admin/settings/test-email');
      alert(res.data.message);
    } catch (e) {
      alert('Email test failed.');
    } finally {
      setIsRefreshing(false);
    }
  };

  // --- Filtering ---

  const filteredHomes = useMemo(() => {
    return homes.filter(h => h.name.toLowerCase().includes(searchQuery.toLowerCase()) || h.adminEmail.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [homes, searchQuery]);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = u.email.toLowerCase().includes(searchQuery.toLowerCase()) || u.name?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const matchesSeverity = severityFilter === 'ALL' || l.severity === severityFilter;
      return matchesSeverity;
    });
  }, [logs, severityFilter]);

  if (loading && !stats && activeTab === 'COMMAND') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-cyan-500/30">
      
      {/* Sidebar / Navigation */}
      <nav className="fixed top-0 left-0 h-full w-24 bg-gray-900/50 border-r border-white/5 flex flex-col items-center py-8 gap-8 backdrop-blur-2xl z-50">
        <div className="w-12 h-12 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-900/20 mb-4">
          <Shield size={24} className="text-white" />
        </div>
        {[
          { id: 'COMMAND', icon: <Layout size={22} />, label: 'Command' },
          { id: 'PROPERTIES', icon: <HomeIcon size={22} />, label: 'Properties' },
          { id: 'DIRECTORY', icon: <Users size={22} />, label: 'Directory' },
          { id: 'INFRA', icon: <Settings size={22} />, label: 'Infra' },
          { id: 'TIMELINE', icon: <Activity size={22} />, label: 'Timeline' },
          { id: 'PROFILE', icon: <User size={22} />, label: 'Profile' }
        ].map(item => (
          <button
            key={item.id}
            onClick={() => { setActiveTab(item.id as any); setSearchQuery(''); }}
            className={`p-4 rounded-2xl transition-all group relative ${
              activeTab === item.id ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-500 hover:text-white'
            }`}
          >
            {item.icon}
            <div className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-[10px] font-black uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-all whitespace-nowrap">
              {item.label}
            </div>
          </button>
        ))}
        <div className="mt-auto">
          <button 
            onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }}
            className="p-4 text-gray-500 hover:text-red-500 transition-all"
          >
            <Power size={22} />
          </button>
        </div>
      </nav>

      <main className="ml-24 p-8 md:p-12">
        
        {/* Header */}
        <header className="mb-12 flex items-end justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full mb-4">
              <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-500">System Root Authority</span>
            </div>
            <h1 className="text-6xl font-black tracking-tighter">
              {activeTab === 'COMMAND' && "Command Center"}
              {activeTab === 'PROPERTIES' && "Properties"}
              {activeTab === 'DIRECTORY' && "Directory"}
              {activeTab === 'INFRA' && "Infrastructure"}
              {activeTab === 'TIMELINE' && "Activity Timeline"}
              {activeTab === 'PROFILE' && "Identity & Rewards"}
            </h1>
          </div>
          <div className="flex gap-4">
            <button onClick={fetchAllData} className={`p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all ${isRefreshing ? 'animate-spin' : ''}`}>
              <RefreshCw size={20} />
            </button>
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-gray-400 flex items-center gap-3">
              <Calendar size={18} />
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </header>

        {/* --- PAGE 1: COMMAND CENTER --- */}
        {activeTab === 'COMMAND' && stats && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Top Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <StatCard label="Total Homes" value={stats.totalHomes.count} trend={stats.totalHomes.trend} icon={<HomeIcon className="text-cyan-400" />} onClick={() => setActiveTab('PROPERTIES')} />
              <StatCard label="Platform Users" value={stats.totalUsers.total} trend={stats.totalUsers.trend} icon={<Users className="text-purple-400" />} onClick={() => setActiveTab('DIRECTORY')} />
              <StatCard label="Connected Nodes" value={stats.connectedNodes.total} trend={stats.connectedNodes.trend} icon={<Zap className="text-orange-400" />} />
              <StatCard label="Active Sessions" value={stats.activeSessions.count} trend={stats.activeSessions.trend} icon={<Activity className="text-blue-400" />} />
            </div>

            {/* Charts & Health */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-gray-900/40 border border-white/5 rounded-[3rem] p-10">
                <div className="flex items-center justify-between mb-10">
                  <h3 className="text-xl font-bold flex items-center gap-3"><TrendingUp className="text-green-500" /> Platform Growth</h3>
                  <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                    <button className="px-4 py-2 bg-white/10 text-white rounded-lg text-[10px] font-black uppercase tracking-widest">30 Days</button>
                    <button className="px-4 py-2 text-gray-500 rounded-lg text-[10px] font-black uppercase tracking-widest">90 Days</button>
                  </div>
                </div>
                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={growthData}>
                      <defs>
                        <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis dataKey="name" stroke="#ffffff30" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#ffffff30" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111', border: '1px solid #ffffff10', borderRadius: '12px' }}
                        itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                      />
                      <Area type="monotone" dataKey="users" stroke="#06b6d4" fillOpacity={1} fill="url(#colorUsers)" strokeWidth={3} />
                      <Area type="monotone" dataKey="devices" stroke="#8b5cf6" fillOpacity={0} strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-8">
                <div className="bg-gray-900/40 border border-white/5 rounded-[3rem] p-10">
                  <h3 className="text-xl font-bold mb-8 flex items-center gap-3"><ShieldAlert className="text-red-500" /> Infra Health</h3>
                  <div className="space-y-6">
                    {health && Object.entries(health).map(([key, data]: [string, any]) => (
                      <div key={key} className="flex items-center justify-between p-5 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                        <div>
                          <div className="text-xs font-black uppercase tracking-widest text-gray-500 mb-1">{key.replace(/([A-Z])/g, ' $1')}</div>
                          <div className="text-sm font-bold">{data.latency || data.value || 'Active'}</div>
                        </div>
                        <div className={`px-3 py-1 rounded-lg text-[10px] font-black ${data.status === 'ONLINE' || data.status === 'HEALTHY' || data.status === 'OPTIMAL' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                          {data.status}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-cyan-600/20 to-blue-600/20 border border-cyan-500/20 rounded-[3rem] p-10 flex flex-col justify-center items-center text-center">
                  <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-4">
                    <Database size={32} className="text-cyan-400" />
                  </div>
                  <h4 className="text-lg font-bold mb-2">Automated Backups</h4>
                  <p className="text-sm text-gray-400 mb-6">Redundant platform state synchronization active.</p>
                  <button 
                    onClick={handleBackup}
                    className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-cyan-900/20 transition-all active:scale-95"
                  >
                    Backup Now
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-gray-900/40 border border-white/5 rounded-[3rem] p-10">
                <h3 className="text-xl font-bold mb-8">System Operations</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setShowCreateHome(true)} className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/10 rounded-[2rem] hover:bg-white/10 transition-all group">
                    <Plus size={32} className="text-cyan-400 mb-4 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold uppercase tracking-widest">Create Home</span>
                  </button>
                  <button onClick={() => { setActiveTab('DIRECTORY'); setRoleFilter('HOME_ADMIN'); }} className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/10 rounded-[2rem] hover:bg-white/10 transition-all group">
                    <UserPlus size={32} className="text-purple-400 mb-4 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold uppercase tracking-widest">Invite Admin</span>
                  </button>
                  <button onClick={() => setActiveTab('INFRA')} className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/10 rounded-[2rem] hover:bg-white/10 transition-all group">
                    <Settings size={32} className="text-orange-400 mb-4 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold uppercase tracking-widest">Settings</span>
                  </button>
                  <button onClick={handleExportLogs} className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/10 rounded-[2rem] hover:bg-white/10 transition-all group">
                    <FileText size={32} className="text-blue-400 mb-4 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold uppercase tracking-widest">Full Report</span>
                  </button>
                </div>
              </div>

              <div className="bg-gray-900/40 border border-white/5 rounded-[3rem] p-10 overflow-hidden">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-bold">Recent Alerts</h3>
                  <button onClick={() => setActiveTab('TIMELINE')} className="text-[10px] font-black uppercase tracking-widest text-cyan-500 hover:text-cyan-400">View All</button>
                </div>
                <div className="space-y-4">
                  {logs.slice(0, 4).map((alert, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                      <div className={`p-2 rounded-lg ${alert.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-500' : alert.severity === 'WARNING' ? 'bg-orange-500/20 text-orange-500' : 'bg-cyan-500/20 text-cyan-500'}`}>
                        {alert.severity === 'CRITICAL' ? <ShieldAlert size={16}/> : <AlertCircle size={16}/>}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold truncate max-w-[300px]">{alert.action}</div>
                        <div className="text-[10px] text-gray-500 font-black uppercase tracking-widest">{new Date(alert.timestamp).toLocaleTimeString()}</div>
                      </div>
                      <ChevronRight size={16} className="text-gray-700" />
                    </div>
                  ))}
                  {logs.length === 0 && <p className="text-center text-gray-500 py-10">No recent alerts recorded.</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- PAGE 2: PROPERTIES (HOMES) --- */}
        {activeTab === 'PROPERTIES' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-col md:flex-row gap-6 mb-10">
              <div className="flex-1 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                <input 
                  type="text" 
                  placeholder="Search properties by name, admin email, or unique ID..." 
                  className="w-full bg-white/5 border border-white/10 rounded-3xl py-5 pl-16 pr-6 outline-none focus:border-cyan-500 transition-all font-medium text-lg"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button 
                onClick={() => setShowCreateHome(true)}
                className="px-10 py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-3xl flex items-center gap-3 transition-all shadow-xl shadow-cyan-950/20"
              >
                <Plus size={24} /> Create Home
              </button>
            </div>

            <div className="bg-gray-900/40 border border-white/5 rounded-[3rem] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5">
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Instance Identity</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Root Administrator</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">Hardware</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">Population</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Status</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500 text-right">Control</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHomes.map(home => (
                    <tr key={home.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-all group">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-5">
                          <div className="w-14 h-14 bg-cyan-500/10 text-cyan-500 rounded-2xl flex items-center justify-center font-black">
                            <HomeIcon size={24} />
                          </div>
                          <div>
                            <div className="text-lg font-black text-white">{home.name}</div>
                            <div className="text-[10px] font-black text-gray-600 uppercase tracking-widest mt-1">ID: {home.id.slice(0, 8)}...</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="font-bold text-white mb-1">{home.adminName || 'Unprovisioned'}</div>
                        <div className="text-xs text-gray-500">{home.adminEmail}</div>
                      </td>
                      <td className="px-10 py-8 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className="text-xl font-black text-cyan-400">{home.deviceCount}</span>
                          <span className="text-[8px] font-black uppercase tracking-tighter text-gray-600">Connected Nodes</span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className="text-xl font-black text-purple-400">{home.userCount}</span>
                          <span className="text-[8px] font-black uppercase tracking-tighter text-gray-600">Total Users</span>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${home.status === 'SUSPENDED' ? 'bg-red-500' : 'bg-green-500 animate-pulse'}`} />
                          <span className={`text-[10px] font-black uppercase tracking-widest ${home.status === 'SUSPENDED' ? 'text-red-500' : 'text-green-500'}`}>
                            {home.status === 'SUSPENDED' ? 'Suspended' : 'Operational'}
                          </span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all">
                          <button className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all text-gray-400 hover:text-white" title="View Logs"><Activity size={18}/></button>
                          <button className="p-3 bg-white/5 hover:bg-cyan-500/20 rounded-xl transition-all text-gray-400 hover:text-cyan-400" title="Transfer Ownership"><ExternalLink size={18}/></button>
                          <button onClick={() => handleDeleteHome(home.id)} className="p-3 bg-white/5 hover:bg-red-500/20 rounded-xl transition-all text-gray-400 hover:text-red-500" title="Delete Home"><Trash2 size={18}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredHomes.length === 0 && (
                <div className="py-32 text-center">
                  <HomeIcon size={48} className="mx-auto text-gray-800 mb-4" />
                  <p className="text-gray-500 font-bold">No property matches your search parameters.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- PAGE 3: DIRECTORY (USERS) --- */}
        {activeTab === 'DIRECTORY' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
             <div className="flex flex-col md:flex-row gap-6 mb-10">
              <div className="flex-1 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                <input 
                  type="text" 
                  placeholder="Search user database by name, email, or role..." 
                  className="w-full bg-white/5 border border-white/10 rounded-3xl py-5 pl-16 pr-6 outline-none focus:border-purple-500 transition-all font-medium text-lg"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex bg-white/5 p-1 rounded-3xl border border-white/10">
                {['ALL', 'SUPER_ADMIN', 'HOME_ADMIN', 'MEMBER', 'GUEST'].map(role => (
                  <button 
                    key={role} 
                    onClick={() => setRoleFilter(role)}
                    className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${roleFilter === role ? 'bg-white/10 text-white shadow-xl shadow-black/40' : 'text-gray-500 hover:text-white'}`}
                  >
                    {role.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-gray-900/40 border border-white/5 rounded-[3rem] overflow-hidden">
               <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5">
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Identity Profile</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Security Clearance</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Associated Hub</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">Interactions</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500">Status</th>
                    <th className="px-10 py-8 text-[10px] font-black uppercase tracking-widest text-gray-500 text-right">Authority</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(user => (
                    <tr key={user.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-all group">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-5">
                          <div className={`w-14 h-14 rounded-full flex items-center justify-center font-black text-xl shadow-inner ${
                            user.role === 'SUPER_ADMIN' ? 'bg-red-500/20 text-red-500' : 
                            user.role === 'HOME_ADMIN' ? 'bg-cyan-500/20 text-cyan-500' : 'bg-gray-800 text-gray-500'
                          }`}>
                            {user.name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-lg font-black text-white">{user.name || 'Incognito User'}</div>
                            <div className="text-xs text-gray-500 font-medium">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.1em] border ${
                          user.role === 'SUPER_ADMIN' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 
                          user.role === 'HOME_ADMIN' ? 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20' : 
                          'bg-white/5 text-gray-500 border-white/10'
                        }`}>
                          {user.role === 'SUPER_ADMIN' ? <ShieldAlert size={12}/> : user.role === 'HOME_ADMIN' ? <UserCheck size={12}/> : <Users size={12}/>}
                          {user.role.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-2 text-gray-400">
                          <HomeIcon size={14} className="text-gray-600" />
                          <span className="font-bold text-sm">{user.homeName || 'Global Authority'}</span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-center">
                        <div className="text-xl font-black text-white">{user.activityCount}</div>
                        <div className="text-[8px] font-black uppercase tracking-tighter text-gray-600">Events Recorded</div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-2">
                           <div className={`w-2 h-2 rounded-full ${user.expiresAt && new Date(user.expiresAt) < new Date() ? 'bg-red-500' : 'bg-green-500'}`} />
                           <span className={`text-[10px] font-black uppercase ${user.expiresAt && new Date(user.expiresAt) < new Date() ? 'text-red-500' : 'text-green-500'}`}>
                              {user.expiresAt && new Date(user.expiresAt) < new Date() ? 'Suspended' : 'Authorized'}
                           </span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all">
                          <button onClick={() => handleImpersonate(user.id)} className="p-3 bg-white/5 hover:bg-cyan-500/20 rounded-xl transition-all text-gray-400 hover:text-cyan-400" title="Impersonate User"><ExternalLink size={18}/></button>
                          <button onClick={() => handleSuspendUser(user)} className="p-3 bg-white/5 hover:bg-blue-500/20 rounded-xl transition-all text-gray-400 hover:text-blue-400" title="Toggle Access"><RefreshCw size={18}/></button>
                          <button className="p-3 bg-white/5 hover:bg-red-500/20 rounded-xl transition-all text-gray-400 hover:text-red-500" title="Delete Account"><UserX size={18}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- PAGE 4: INFRASTRUCTURE (SETTINGS) --- */}
        {activeTab === 'INFRA' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div className="space-y-10">
                <section className="bg-gray-900/40 border border-white/5 rounded-[3.5rem] p-12">
                   <h3 className="text-2xl font-black mb-10 flex items-center gap-4"><Mail className="text-blue-500" /> SMTP Outbound</h3>
                   <div className="grid grid-cols-2 gap-6">
                     <div className="col-span-2 space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">SMTP Gateway / Host</label>
                        <input id="smtp-server" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_SERVER')?.value || ''} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Port</label>
                        <input id="smtp-port" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_PORT')?.value || '587'} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">From / Sender Email</label>
                        <input id="smtp-from" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_FROM')?.value || ''} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Username</label>
                        <input id="smtp-user" type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_USER')?.value || ''} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Password</label>
                        <input id="smtp-pass" type="password" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold text-gray-300 outline-none focus:border-blue-500 transition-all" defaultValue={settings.find(s => s.key === 'SMTP_PASS')?.value || ''} />
                     </div>
                     
                     <div className="col-span-2 grid grid-cols-2 gap-4 mt-2">
                       <button 
                         onClick={() => {
                           const server = (document.getElementById('smtp-server') as HTMLInputElement).value;
                           const port = (document.getElementById('smtp-port') as HTMLInputElement).value;
                           const from = (document.getElementById('smtp-from') as HTMLInputElement).value;
                           const user = (document.getElementById('smtp-user') as HTMLInputElement).value;
                           const pass = (document.getElementById('smtp-pass') as HTMLInputElement).value;
                           handleSaveSettings([
                             { key: 'SMTP_SERVER', value: server },
                             { key: 'SMTP_PORT', value: port },
                             { key: 'SMTP_FROM', value: from },
                             { key: 'SMTP_USER', value: user },
                             { key: 'SMTP_PASS', value: pass }
                           ]);
                         }}
                         className="py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2"
                       >
                         <Save size={16} /> Save Settings
                       </button>
                       <button onClick={handleTestEmail} className="py-4 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-blue-500/20 transition-all">
                          Validate Mail Protocol
                       </button>
                     </div>
                   </div>
                </section>
              </div>

              <div className="space-y-10">
                <section className="bg-gray-900/40 border border-white/5 rounded-[3.5rem] p-12">
                   <h3 className="text-2xl font-black mb-10 flex items-center gap-4"><Power className="text-red-500" /> System Control</h3>
                   <div className="space-y-6">
                     {[
                       { key: 'MAINTENANCE_MODE', label: 'Maintenance Protocol', desc: 'Deny access to all non-admin infrastructure.' },
                       { key: 'ALLOW_REGISTRATION', label: 'Open Recruitment', desc: 'Allow external Home Admins to register.' },
                       { key: 'GUEST_ACCESS_ENABLED', label: 'Guest Credentials', desc: 'Enable creation of temporary access tokens.' },
                       { key: 'EMAIL_VERIFICATION_REQUIRED', label: 'Verified Identity', desc: 'Require 2FA via email for all new accounts.' }
                     ].map(ctrl => (
                       <div key={ctrl.key} className="flex items-center justify-between p-6 bg-white/5 rounded-[2.5rem] border border-white/5">
                          <div>
                            <div className="text-lg font-black mb-1">{ctrl.label}</div>
                            <div className="text-xs text-gray-500 font-medium">{ctrl.desc}</div>
                          </div>
                          <button 
                            onClick={() => handleToggleProtocol(ctrl.key)}
                            className={`w-16 h-10 rounded-full relative transition-all ${settings.find(s => s.key === ctrl.key)?.value === 'true' ? 'bg-cyan-500 shadow-lg shadow-cyan-900/40' : 'bg-gray-800'}`}
                          >
                            <div className={`absolute top-1.5 w-7 h-7 bg-white rounded-full shadow-md transition-all ${settings.find(s => s.key === ctrl.key)?.value === 'true' ? 'left-7.5' : 'left-1.5'}`} />
                          </button>
                       </div>
                     ))}
                   </div>
                </section>

                <section className="bg-gradient-to-br from-red-600/20 to-orange-600/20 border border-red-500/20 rounded-[3.5rem] p-12">
                   <div className="flex items-center gap-6 mb-8">
                     <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center">
                        <Database size={40} className="text-red-400" />
                     </div>
                     <div>
                        <h3 className="text-2xl font-black">Data Integrity</h3>
                        <p className="text-red-300/60 font-bold text-sm">Full System State Encryption & Backup</p>
                     </div>
                   </div>
                   <p className="text-gray-400 text-sm mb-10 leading-relaxed font-medium">This operation snapshot will be stored in redundant cold storage.</p>
                   <div className="grid grid-cols-2 gap-4">
                     <button onClick={handleBackup} className="py-5 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-red-950/20 flex items-center justify-center gap-3 active:scale-95 transition-all">
                       <Plus /> Initialize
                     </button>
                     <button className="py-5 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                       <Download /> Download
                     </button>
                   </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {/* --- PAGE 5: TIMELINE (LOGS) --- */}
        {activeTab === 'TIMELINE' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex items-center justify-between mb-10">
              <div className="flex gap-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input 
                    type="text" 
                    placeholder="Filter by action or user..." 
                    className="bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 outline-none focus:border-cyan-500 font-bold" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select 
                  className="bg-white/5 border border-white/10 rounded-2xl px-6 py-3 font-bold text-gray-400 outline-none"
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                >
                  <option value="ALL">All Severities</option>
                  <option value="CRITICAL">Critical Only</option>
                  <option value="WARNING">Warnings</option>
                  <option value="INFO">Information</option>
                </select>
              </div>
              <button onClick={handleExportLogs} className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white/10 transition-all">
                <Download size={16} /> Export to CSV
              </button>
            </div>

            <div className="space-y-4">
              {filteredLogs.filter(l => l.username.toLowerCase().includes(searchQuery.toLowerCase()) || l.action.toLowerCase().includes(searchQuery.toLowerCase())).map((log, i) => (
                <div key={log.id} className="flex gap-8 group">
                  <div className="flex flex-col items-center">
                    <div className={`w-4 h-4 rounded-full border-4 border-black ring-2 ${
                      log.severity === 'CRITICAL' ? 'ring-red-500 bg-red-500' : 
                      log.severity === 'WARNING' ? 'ring-orange-500 bg-orange-500' : 'ring-cyan-500 bg-cyan-500'
                    }`} />
                    <div className="w-0.5 flex-1 bg-white/5 my-2" />
                  </div>
                  <div className="flex-1 pb-10">
                    <div className="bg-gray-900/40 border border-white/5 rounded-[2rem] p-8 group-hover:border-white/10 transition-all group-hover:translate-x-2">
                       <div className="flex justify-between items-start mb-4">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1 block">{new Date(log.timestamp).toLocaleString()}</span>
                            <div className="text-lg font-black text-white">{log.action}</div>
                          </div>
                          <div className={`px-3 py-1 rounded-lg text-[10px] font-black ${
                            log.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-500' : 
                            log.severity === 'WARNING' ? 'bg-orange-500/20 text-orange-500' : 'bg-cyan-500/20 text-cyan-500'
                          }`}>
                            {log.severity}
                          </div>
                       </div>
                       <div className="flex items-center gap-6">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-white/5 rounded-full flex items-center justify-center">
                              <Users size={12} className="text-gray-500" />
                            </div>
                            <span className="text-xs font-bold text-gray-400">{log.username}</span>
                          </div>
                          {log.deviceName && (
                             <div className="flex items-center gap-2">
                                <div className="w-6 h-6 bg-white/5 rounded-full flex items-center justify-center">
                                  <Zap size={12} className="text-gray-500" />
                                </div>
                                <span className="text-xs font-bold text-gray-400">{log.deviceName}</span>
                             </div>
                          )}
                       </div>
                    </div>
                  </div>
                </div>
              ))}
              {filteredLogs.length === 0 && <p className="text-center text-gray-500 py-32">No logs found matching your criteria.</p>}
            </div>
          </div>
        )}

        {/* --- PAGE 6: PROFILE & ACHIEVEMENTS --- */}
        {activeTab === 'PROFILE' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-1 space-y-10">
                   <div className="bg-gray-900/40 border border-white/5 rounded-[3.5rem] p-12 text-center">
                      <div className="relative inline-block mb-6">
                        <div className="w-32 h-32 bg-gradient-to-tr from-cyan-600 to-purple-600 rounded-full p-1 shadow-2xl">
                          <div className="w-full h-full bg-black rounded-full flex items-center justify-center overflow-hidden">
                            <span className="text-5xl font-black tracking-tighter">SA</span>
                          </div>
                        </div>
                        <div className="absolute bottom-0 right-0 w-10 h-10 bg-cyan-500 border-4 border-black rounded-full flex items-center justify-center">
                          <ShieldCheck size={20} className="text-white" />
                        </div>
                      </div>
                      <h2 className="text-3xl font-black mb-1">Root Admin</h2>
                      <p className="text-gray-500 font-bold mb-8">admin@nexus.system</p>
                      <div className="flex justify-center gap-4">
                        <div className="bg-white/5 px-6 py-3 rounded-2xl border border-white/5">
                           <div className="text-xl font-black text-cyan-400">2,450</div>
                           <div className="text-[8px] font-black uppercase tracking-widest text-gray-600">XP Points</div>
                        </div>
                        <div className="bg-white/5 px-6 py-3 rounded-2xl border border-white/5">
                           <div className="text-xl font-black text-purple-400">{achievements.length}</div>
                           <div className="text-[8px] font-black uppercase tracking-widest text-gray-600">Badges</div>
                        </div>
                      </div>
                   </div>

                   <div className="bg-gray-900/40 border border-white/5 rounded-[3.5rem] p-10">
                      <h3 className="text-xl font-bold mb-8">Preferences</h3>
                      <div className="space-y-6">
                         <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-gray-400">Interface Theme</span>
                            <div className="bg-white/5 p-1 rounded-xl flex border border-white/10">
                              <button className="px-4 py-2 bg-white/10 rounded-lg"><Zap size={14}/></button>
                              <button className="px-4 py-2 text-gray-600"><Clock size={14}/></button>
                            </div>
                         </div>
                         <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-gray-400">Core Language</span>
                            <span className="text-sm font-black text-white">English (US)</span>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="lg:col-span-2 space-y-8">
                   <h3 className="text-2xl font-black flex items-center gap-4"><Award className="text-yellow-500" /> Platform Achievements</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     {achievements.map((badge) => (
                       <div key={badge.id} className="bg-gray-900/40 border border-white/5 rounded-3xl p-8 flex gap-6 group hover:border-yellow-500/30 transition-all hover:bg-yellow-500/5">
                          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-4xl group-hover:scale-110 transition-transform">
                            {badge.icon}
                          </div>
                          <div className="flex-1">
                             <div className="flex justify-between items-start mb-2">
                                <h4 className="text-lg font-black">{badge.name}</h4>
                                <span className="text-[10px] font-black text-yellow-500 uppercase tracking-widest">+{badge.threshold * 10} XP</span>
                             </div>
                             <p className="text-xs text-gray-500 font-medium mb-4 leading-relaxed">{badge.description}</p>
                             <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-yellow-500 to-orange-500" style={{ width: '100%' }} />
                             </div>
                          </div>
                       </div>
                     ))}
                   </div>
                </div>
             </div>
          </div>
        )}

      </main>

      {/* --- CREATE HOME MODAL --- */}
      {showCreateHome && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-xl bg-black/60 animate-in fade-in duration-300">
           <div className="bg-gray-900 border border-white/10 rounded-[3.5rem] w-full max-w-2xl overflow-hidden shadow-2xl shadow-cyan-950/20 animate-in zoom-in-95 duration-300">
              <div className="p-12">
                 <div className="flex items-center justify-between mb-10">
                    <div>
                      <h2 className="text-3xl font-black mb-1">Provision New Property</h2>
                      <p className="text-gray-500 font-medium">Initialize a new smart home instance on the global network.</p>
                    </div>
                    <button onClick={() => setShowCreateHome(false)} className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all"><Power size={20} className="rotate-45"/></button>
                 </div>

                 <div className="space-y-8">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Instance Name</label>
                       <input 
                         type="text" 
                         placeholder="e.g. Nexus Alpha" 
                         className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg font-bold outline-none focus:border-cyan-500" 
                         value={newHome.name}
                         onChange={(e) => setNewHome({ ...newHome, name: e.target.value })}
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Root Admin Email</label>
                       <input 
                         type="email" 
                         placeholder="admin@example.com" 
                         className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg font-bold outline-none focus:border-cyan-500" 
                         value={newHome.adminEmail}
                         onChange={(e) => setNewHome({ ...newHome, adminEmail: e.target.value })}
                       />
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Timezone</label>
                        <select 
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold outline-none"
                          value={newHome.timezone}
                          onChange={(e) => setNewHome({ ...newHome, timezone: e.target.value })}
                        >
                           <option>UTC +0:00</option>
                           <option>UTC +5:30</option>
                           <option>UTC -8:00</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Hardware Limit</label>
                        <input 
                          type="number" 
                          defaultValue={50} 
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 font-bold outline-none" 
                          value={newHome.limit}
                          onChange={(e) => setNewHome({ ...newHome, limit: parseInt(e.target.value) })}
                        />
                      </div>
                    </div>
                    
                    <div className="pt-4 flex gap-4">
                       <button onClick={() => setShowCreateHome(false)} className="flex-1 py-5 bg-white/5 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-white/10 transition-all">Cancel</button>
                       <button 
                         onClick={handleCreateHome}
                         disabled={loading}
                         className="flex-[2] py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-cyan-900/20 transition-all active:scale-95 disabled:opacity-50"
                       >
                         {loading ? 'Processing...' : 'Initialize Home'}
                       </button>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* --- INVITATION SUCCESS MODAL --- */}
      {invitationLink && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 backdrop-blur-2xl bg-black/80 animate-in fade-in duration-500">
           <div className="bg-gray-900 border border-cyan-500/20 rounded-[3.5rem] w-full max-w-xl p-12 text-center shadow-2xl shadow-cyan-900/20 animate-in zoom-in-95">
              <div className="w-20 h-20 bg-cyan-500/10 text-cyan-500 rounded-3xl flex items-center justify-center mx-auto mb-8">
                 <Mail size={40} />
              </div>
              <h2 className="text-3xl font-black mb-4">Invitation Generated</h2>
              <p className="text-gray-500 font-medium mb-8 leading-relaxed">
                The account has been created securely. Share this unique activation link with the user so they can set their password.
              </p>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-8 break-all font-mono text-xs text-cyan-400">
                {invitationLink}
              </div>
              <div className="flex gap-4">
                 <button 
                   onClick={() => {
                     navigator.clipboard.writeText(invitationLink);
                     alert('Link copied to clipboard!');
                   }}
                   className="flex-1 py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-2xl transition-all"
                 >
                   Copy Link
                 </button>
                 <button 
                   onClick={() => setInvitationLink(null)}
                   className="flex-1 py-5 bg-white/5 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-white/10 transition-all"
                 >
                   Done
                 </button>
              </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default SuperAdminDashboard;
