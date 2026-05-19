import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDeviceStore } from '../store/deviceStore';
import { useRoomStore } from '../store/roomStore';
import api from '../services/api';
import DeviceCard from '../components/DeviceCard';
import RoomSelector from '../components/RoomSelector';
import AnalyticsChart from '../components/AnalyticsChart';
import Room3DView from '../components/Room3DView';
import RoomDashboard from '../components/RoomDashboard';
import { io } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { LayoutGrid, Box, History, RefreshCcw, Zap, Activity, Cpu, CheckCircle2, Thermometer, Droplets, TrendingUp, TrendingDown, Battery, ShieldCheck } from 'lucide-react';
import SensorGrid from '../components/SensorGrid';
import AutomationBuilder from '../components/AutomationBuilder';
import { useAutomationStore } from '../store/automationStore';

const Dashboard: React.FC = () => {
  const { devices, fetchDevices, websocketUpdateDevice } = useDeviceStore();
  const { rooms, fetchRooms, activeRoomId } = useRoomStore();
  const { user } = useAuthStore();
  const [viewMode, setViewMode] = React.useState<'GRID' | '3D'>('GRID');
  const [activeTab, setActiveTab] = React.useState<'DEVICES' | 'SENSORS' | 'AUTOMATIONS'>('DEVICES');
  const [timeLeft, setTimeLeft] = React.useState<string>('');
  const { fetchAutomations } = useAutomationStore();
  const [syncing, setSyncing] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState<any>(null);

  const fetchSummary = async () => {
    try {
      const res = await api.get('/sensors/summary');
      setSummary(res.data.summary);
    } catch(e) {}
  };

  useEffect(() => {
    fetchRooms();
    fetchDevices();
    fetchAutomations();
    fetchSummary();
    
    // Auto-sync on load
    const syncOnLoad = async () => {
      try {
        setSyncing(true);
        await api.post('/tuya/sync');
        await fetchDevices();
      } catch(e) {} finally {
        setSyncing(false);
      }
    };
    syncOnLoad();

    // Socket.io connection for real-time updates
    const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001');
    if (user?.id) {
      socket.emit('join_user_stream', user.id);
    }
    socket.on('deviceUpdate', (deviceData: any) => {
      websocketUpdateDevice(deviceData);
    });

    // Guest Expiry timer
    if (user?.role === 'GUEST' && user?.expiresAt) {
      const interval = setInterval(() => {
        const diff = new Date(user.expiresAt).getTime() - Date.now();
        if (diff <= 0) {
          setTimeLeft('Expired');
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          setTimeLeft(`${hours}h ${mins}m remaining`);
        }
      }, 1000);
      return () => {
        socket.disconnect();
        clearInterval(interval);
      };
    }

    return () => {
      socket.disconnect();
    };
  }, [fetchRooms, fetchDevices, websocketUpdateDevice, user]);

  useEffect(() => {
    // Poll for status updates every 10 seconds
    const interval = setInterval(() => {
      fetchDevices();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchDevices]);

  const filteredDevices = activeTab === 'DEVICES'
    ? (activeRoomId ? devices.filter(d => d.roomId === activeRoomId) : devices)
    : devices.filter(d => ['sensor', 'contact', 'motion', 'temp_humid'].includes(d.type || ''));

  const [syncError, setSyncError] = React.useState<string | null>(null);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncError(null);
      const res = await api.post('/tuya/sync');
      await fetchDevices();
      setToast(res.data.message);
      setTimeout(() => setToast(null), 5000);
    } catch(err: any) {
      setSyncError(err.response?.data?.error || err.message || "Failed to sync");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-black tracking-tighter text-white">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-300 to-gray-500">Nexus</span>{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Dashboard</span>
            </h1>
            <div className="flex items-center gap-2 text-gray-500 font-medium">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                <span>Welcome back, {user?.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full lg:w-auto">
             {/* Main Tabs */}
             <div className="flex bg-gray-900/80 backdrop-blur-md p-1.5 rounded-2xl border border-white/5 shadow-2xl flex-1 lg:flex-none">
                {[
                    { id: 'DEVICES', label: 'All Devices', icon: <Cpu size={16} /> },
                    { id: 'SENSORS', label: 'Sensors', icon: <Activity size={16} /> },
                    { id: 'AUTOMATIONS', label: 'Automations', icon: <Zap size={16} /> }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`flex-1 lg:flex-none px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 ${
                            activeTab === tab.id 
                            ? 'bg-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
                            : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                        }`}
                    >
                        {tab.icon} {tab.label}
                    </button>
                ))}
             </div>

             <div className="h-10 w-px bg-white/5 mx-2 hidden lg:block" />

             {/* Secondary Actions */}
             <div className="flex gap-2">
                <button 
                  onClick={() => setViewMode(viewMode === 'GRID' ? '3D' : 'GRID')}
                  className={`p-3 rounded-2xl border transition-all duration-300 ${viewMode === '3D' ? 'bg-cyan-500 border-cyan-400 text-white shadow-lg' : 'bg-gray-900 border-white/5 text-gray-400 hover:text-white hover:border-white/10'}`}
                  title="Switch View Mode"
                >
                  {viewMode === 'GRID' ? <Box size={20} /> : <LayoutGrid size={20} />}
                </button>
                
                <Link 
                  to="/audit"
                  className="p-3 bg-gray-900 border border-white/5 text-gray-400 hover:text-white hover:border-white/10 rounded-2xl transition-all"
                  title="History Timeline"
                >
                  <History size={20} />
                </Link>

                <button 
                  onClick={handleSync}
                  disabled={syncing}
                  className="p-3 bg-gray-900 border border-white/5 text-gray-400 hover:text-white hover:border-white/10 rounded-2xl transition-all group relative"
                  title="Sync Tuya"
                >
                  <RefreshCcw size={20} className={`${syncing ? 'animate-spin' : 'group-active:rotate-180'} transition-all duration-500`} />
                  {syncing && <span className="absolute -top-1 -right-1 w-3 h-3 bg-cyan-500 rounded-full animate-pulse" />}
                </button>

                {user?.role === 'SUPER_ADMIN' && (
                  <Link 
                    to="/super-admin"
                    className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 rounded-2xl transition-all"
                    title="Super Admin Console"
                  >
                    <ShieldCheck size={20} />
                  </Link>
                )}

                {user?.role === 'HOME_ADMIN' && (
                  <Link 
                    to="/add-device"
                    className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-2xl font-bold transition-all shadow-lg shadow-cyan-900/20"
                  >
                    <span className="hidden sm:inline">Add Device</span>
                    <span className="sm:hidden">+</span>
                  </Link>
                )}
             </div>
          </div>
        </header>

        {/* Environmental Summary Cards */}
        {activeTab === 'SENSORS' && summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="bg-gradient-to-br from-cyan-600 to-blue-700 p-6 rounded-[2rem] text-white shadow-xl shadow-cyan-900/20">
              <div className="flex items-center gap-3 mb-2 opacity-80">
                <Thermometer size={18} />
                <span className="text-[10px] font-black uppercase tracking-widest">Avg Home Temp</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black">{summary.avgTemp?.toFixed(1) || '--'}</span>
                <span className="text-sm font-bold opacity-60">°C</span>
              </div>
            </div>

            <div className="bg-gray-900 border border-white/5 p-6 rounded-[2rem]">
              <div className="flex items-center gap-3 mb-2 text-gray-500">
                <TrendingUp size={18} className="text-orange-400" />
                <span className="text-[10px] font-black uppercase tracking-widest">Peak Heat</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-white">{summary.maxTemp?.toFixed(1) || '--'}</span>
                <span className="text-sm font-bold text-gray-600">°C</span>
              </div>
            </div>

            <div className="bg-gray-900 border border-white/5 p-6 rounded-[2rem]">
              <div className="flex items-center gap-3 mb-2 text-gray-500">
                <TrendingDown size={18} className="text-blue-400" />
                <span className="text-[10px] font-black uppercase tracking-widest">Lowest Temp</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-white">{summary.minTemp?.toFixed(1) || '--'}</span>
                <span className="text-sm font-bold text-gray-600">°C</span>
              </div>
            </div>

            <div className={`p-6 rounded-[2rem] border transition-all ${summary.lowBatteryCount > 0 ? 'bg-red-500/10 border-red-500/50 text-red-500' : 'bg-gray-900 border-white/5 text-gray-500'}`}>
              <div className="flex items-center gap-3 mb-2">
                <Battery size={18} />
                <span className="text-[10px] font-black uppercase tracking-widest">Low Battery</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-black ${summary.lowBatteryCount > 0 ? 'text-red-500' : 'text-gray-400'}`}>{summary.lowBatteryCount}</span>
                <span className="text-xs font-bold opacity-60">Sensors</span>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="mb-6 p-4 bg-cyan-900/30 border border-cyan-800 text-cyan-400 rounded-xl text-sm flex items-center gap-3 animate-in slide-in-from-top-4 duration-300">
            <CheckCircle2 size={18} /> {toast}
          </div>
        )}

        {syncError && (
          <div className="mb-6 p-4 bg-red-900/30 border border-red-800 text-red-400 rounded-xl text-sm flex items-center gap-3">
            <span className="text-lg">⚠️</span> {syncError}
          </div>
        )}

        {activeTab === 'DEVICES' && (
            <section className="mb-10 animate-in slide-in-from-top-2 duration-300">
                <RoomSelector />
            </section>
        )}

        {activeTab === 'DEVICES' && (
          devices.length === 0 ? (
            <div className="text-center py-24 bg-gray-900/60 backdrop-blur-xl rounded-3xl border border-white/10">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Box size={32} className="text-gray-600" />
              </div>
              <h3 className="text-2xl font-bold mb-2 text-white">No Devices Found</h3>
              {user?.role === 'HOME_ADMIN' ? (
                <>
                  <p className="text-gray-500 max-w-sm mx-auto">Go to Profile and link your Tuya account to discover devices, or manually add a device.</p>
                  <div className="mt-8 flex items-center justify-center gap-4">
                    <Link 
                      to="/add-device"
                      className="px-8 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-cyan-900/20"
                    >
                      Add New Device
                    </Link>
                    <button 
                      onClick={handleSync}
                      className="px-8 py-3 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-xl font-bold transition-all"
                    >
                      Sync Tuya
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-gray-500 max-w-sm mx-auto">Your Home Admin has not shared any devices with you yet.</p>
              )}
            </div>
          ) : viewMode === '3D' ? (
            <div className="animate-in fade-in zoom-in duration-500">
               <RoomDashboard 
                 devices={filteredDevices} 
                 room={rooms.find(r => r.id === activeRoomId) || { name: 'HOME' }} 
                 onBack={() => setViewMode('GRID')}
               />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {filteredDevices.map((device) => (
                <DeviceCard key={device.id} device={device} />
              ))}
            </div>
          )
        )}

        {activeTab === 'SENSORS' && <SensorGrid devices={filteredDevices} />}
        {activeTab === 'AUTOMATIONS' && <AutomationBuilder />}

        {user?.role !== 'GUEST' && (
          <div className="mt-12">
              <AnalyticsChart />
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
