import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useDeviceStore } from '../store/deviceStore';
import { Clock, RefreshCcw, LayoutDashboard, Cloud, Smartphone, ChevronUp, Download, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';

const AuditLogs: React.FC = () => {
  const { devices, fetchDevices } = useDeviceStore();
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({ totalToday: 0 });
  const [loading, setLoading] = useState(true);
  
  const [deviceFilter, setDeviceFilter] = useState<string>('');

  useEffect(() => {
    fetchDevices();
    fetchLogsAndStats();
  }, [deviceFilter]);

  const fetchLogsAndStats = async () => {
    try {
      setLoading(true);
      const [logsRes, statsRes] = await Promise.all([
        api.get('/activity', { params: { limit: 100, deviceId: deviceFilter || undefined } }),
        api.get('/activity/stats')
      ]);
      setLogs(logsRes.data.logs);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch audit data:', err);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (logs.length === 0) return;
    const header = "Time,Source,Device,Action,New Value\n";
    const rows = logs.map(l => {
      const time = new Date(l.timestamp).toISOString();
      const source = l.username || 'System';
      const device = l.deviceName || 'Unknown';
      const action = l.action || '';
      const newVal = l.newValue || '';
      return `${time},"${source}","${device}","${action}","${newVal}"`;
    }).join("\n");

    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus_audit_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-12 min-h-screen">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between items-start md:items-center mb-10 gap-4">
            <div>
                <nav className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                    <Link to="/dashboard" className="hover:text-cyan-400 transition-colors">Dashboard</Link>
                    <span className="text-gray-700">/</span>
                    <span className="text-gray-500">Activity Timeline</span>
                </nav>
                <h1 className="text-4xl font-extrabold tracking-tight flex items-center text-white">
                    <Clock className="mr-3 text-cyan-500" size={32} /> Experience History
                </h1>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              {/* Device filter */}
              <div className="flex bg-gray-900/60 border border-white/10 rounded-xl overflow-hidden flex-1 md:flex-none">
                 <div className="px-3 flex items-center bg-white/5 border-r border-white/10">
                    <Filter size={16} className="text-gray-500" />
                 </div>
                 <select 
                   value={deviceFilter}
                   onChange={e => setDeviceFilter(e.target.value)}
                   className="p-2 bg-transparent focus:outline-none flex-1 text-sm text-gray-300"
                 >
                   <option value="" className="bg-gray-900">All Devices</option>
                   {devices.map(d => (
                     <option key={d.id} value={d.id} className="bg-gray-900">{d.name}</option>
                   ))}
                 </select>
              </div>

              <button 
                  onClick={exportCSV} 
                  className="px-4 py-2 bg-gray-900/60 hover:bg-white/5 rounded-xl border border-white/10 transition-colors text-sm font-medium flex items-center gap-2 text-gray-300"
              >
                <Download size={16} className="text-cyan-500" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>

              <button 
                  onClick={fetchLogsAndStats} 
                  disabled={loading}
                  className="p-3 bg-gray-900/60 hover:bg-white/5 rounded-xl border border-white/10 transition-all duration-500 active:rotate-180"
              >
                <RefreshCcw size={18} className={loading ? 'animate-spin text-cyan-500' : 'text-cyan-500'} />
              </button>
            </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="relative group overflow-hidden bg-gray-900/60 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:border-cyan-500/20 transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-[0.04] group-hover:opacity-[0.08] transition-opacity">
                <LayoutDashboard size={80} className="text-white" />
            </div>
            <h3 className="text-gray-500 text-xs font-bold uppercase tracking-widest">Total Actions Today</h3>
            <p className="text-5xl font-black mt-4 bg-clip-text text-transparent bg-gradient-to-r from-cyan-500 to-blue-500">
                {stats.totalToday}
            </p>
          </div>
          
          <div className="relative group overflow-hidden bg-gray-900/60 backdrop-blur-xl border border-white/10 p-6 rounded-2xl hover:border-pink-500/20 transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-[0.04] group-hover:opacity-[0.08] transition-opacity">
                <Smartphone size={80} className="text-white" />
            </div>
            <h3 className="text-gray-500 text-xs font-bold uppercase tracking-widest">Most Active Instance</h3>
            <p className="text-2xl font-bold mt-4 truncate text-pink-400 drop-shadow-[0_0_10px_rgba(236,72,153,0.2)]">
              {stats.mostActiveDevice ? stats.mostActiveDevice.deviceName : 'Idle'}
            </p>
          </div>
        </div>

        {/* Timeline Log */}
        <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden">
          {loading && logs.length === 0 ? (
            <div className="p-20 text-center text-gray-600 flex flex-col items-center">
                <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4" />
                Loading your home's digital history...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-20 text-center">
                <div className="text-gray-600 mb-4 inline-block p-4 bg-white/5 rounded-full">
                    <RefreshCcw size={48} />
                </div>
                <p className="text-gray-600 text-lg">Your activity timeline is currently empty.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {logs.map((log: any) => {
                const isCloud = log.username?.includes('Cloud');
                const timestamp = new Date(log.timestamp);
                
                return (
                    <div key={log.id} className="group p-6 hover:bg-white/[0.02] transition-all flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0">
                      <div className="flex-1 flex items-start space-x-5">
                        <div className={`mt-1 p-3 rounded-2xl flex-shrink-0 ${isCloud ? 'bg-amber-500/10 text-amber-400' : 'bg-cyan-500/10 text-cyan-400'}`}>
                          {isCloud ? <Cloud size={22} /> : <Smartphone size={22} />}
                        </div>
                        
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-3">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${isCloud ? 'border-amber-500/20 text-amber-400 bg-amber-500/5' : 'border-cyan-500/20 text-cyan-400 bg-cyan-500/5'}`}>
                                {isCloud ? 'TUYA APP' : 'NEXUS HUB'}
                            </span>
                            <span className="text-gray-600 text-xs font-medium">
                                {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </span>
                          </div>
                          
                          <p className="text-base text-white">
                            <span className="font-bold">{isCloud ? 'External' : (log.username || 'System')}</span>
                            <span className="mx-2 text-gray-600">→</span>
                            <span className="text-cyan-400 font-medium">{log.deviceName || 'Device'}</span>
                          </p>
                          
                          <div className="flex items-center space-x-2 text-sm">
                            <span className="text-gray-600 uppercase text-[10px] tracking-widest font-bold">Action</span>
                            <span className="text-gray-300 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5 text-xs">{log.action || 'command'}</span>
                            
                            {log.newValue && (
                                <>
                                 <span className="text-gray-700 text-xs">to</span>
                                 <span className={`font-mono font-bold text-xs ${log.newValue === 'ON' ? 'text-green-400' : log.newValue === 'OFF' ? 'text-red-400' : 'text-blue-400'}`}>
                                    {log.newValue}
                                 </span>
                                </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="md:text-right pl-16 md:pl-0">
                         <p className="text-xs text-gray-500 font-mono uppercase tracking-tighter">
                            {timestamp.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                         </p>
                         <p className="text-[10px] text-gray-700 mt-1">ID: {log.id.split('-')[0]}...</p>
                      </div>
                    </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="mt-12 text-center pb-12">
            <button 
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center space-x-2 text-gray-600 hover:text-cyan-400 text-sm font-medium transition-colors"
            >
                <ChevronUp size={16} />
                <span>Return to Top</span>
            </button>
        </div>
      </div>
    </div>
  );

};
export default AuditLogs;
