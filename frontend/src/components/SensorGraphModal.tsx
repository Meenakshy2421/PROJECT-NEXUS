import React, { useEffect, useState } from 'react';
import { 
  X, Calendar, TrendingUp, Activity, 
  Droplets, Info, Bell, Thermometer,
  Download, Camera
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ComposedChart } from 'recharts';
import { Link } from 'react-router-dom';
import api from '../services/api';

interface SensorGraphModalProps {
  device: any;
  onClose: () => void;
}

const SensorGraphModal: React.FC<SensorGraphModalProps> = ({ device, onClose }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [range, setRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [showHumidity, setShowHumidity] = useState(true);

  useEffect(() => {
    fetchData();
  }, [range, device.id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [histRes, statsRes] = await Promise.all([
        api.get(`/sensors/${device.id}/history?range=${range}`),
        api.get(`/sensors/${device.id}/statistics?range=${range}`)
      ]);
      setHistory(histRes.data.history);
      setStats(statsRes.data.stats);
    } catch (e) {
      console.error('Failed to fetch sensor data', e);
    } finally {
      setLoading(false);
    }
  };

  const toF = (c: number) => (c * 9/5) + 32;
  const formatVal = (v: any) => {
    if (v === null || v === undefined) return '--';
    const val = Number(v);
    if (isNaN(val)) return '--';
    return unit === 'C' ? val.toFixed(1) : toF(val).toFixed(1);
  };

  const exportCSV = () => {
    const headers = ['Timestamp', 'Temperature (°C)', 'Humidity (%)', 'Battery (%)'];
    const rows = history.map(h => [h.timestamp, h.temperature, h.humidity, h.battery]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${device.name}_history_${range}.csv`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-gray-950 border border-white/10 w-full max-w-5xl rounded-[3rem] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-cyan-500 rounded-3xl shadow-[0_0_30px_rgba(6,182,212,0.4)]">
              <Thermometer size={28} className="text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-black text-white tracking-tighter">{device.name}</h2>
              <p className="text-gray-400 font-medium">Environmental Analytics & Trends</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5">
              {(['24h', '7d', '30d'] as const).map(r => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${range === r ? 'bg-cyan-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <Link 
              to={`/sensors/${device.id}/settings`}
              className="p-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-2xl transition-all border border-white/5 flex items-center gap-2 group"
              title="Alarm Thresholds"
            >
              <Bell size={18} className="group-hover:rotate-12 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Settings</span>
            </Link>
            <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all">
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
            {[
              { label: 'Current', val: formatVal(stats?.current?.temperature), unit: `°${unit}`, icon: <TrendingUp className="text-cyan-400" /> },
              { label: 'Min / Max', val: `${formatVal(stats?.minTemp)} / ${formatVal(stats?.maxTemp)}`, unit: `°${unit}`, icon: <Activity className="text-purple-400" /> },
              { label: 'Heat Index', val: formatVal(stats?.heatIndex), unit: `°${unit}`, icon: <Droplets className="text-orange-400" /> },
              { label: 'Dew Point', val: formatVal(stats?.dewPoint), unit: `°${unit}`, icon: <Info className="text-blue-400" /> }
            ].map((s, i) => (
              <div key={i} className="bg-white/5 border border-white/5 p-6 rounded-[2rem] hover:border-white/10 transition-all">
                 <div className="flex items-center gap-3 mb-2 text-gray-500">
                    {s.icon}
                    <span className="text-[10px] font-black uppercase tracking-widest">{s.label}</span>
                 </div>
                 <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">{s.val}</span>
                    <span className="text-sm font-bold text-gray-600">{s.unit}</span>
                 </div>
              </div>
            ))}
          </div>

          {/* Chart Section */}
          <div className="bg-white/5 border border-white/5 rounded-[3rem] p-8 mb-8">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                 <Calendar className="text-cyan-400" />
                 Environmental Timeline
              </h3>
              <div className="flex items-center gap-4">
                 <button 
                   onClick={() => setUnit(unit === 'C' ? 'F' : 'C')}
                   className="px-4 py-2 bg-gray-900 border border-white/10 rounded-xl text-xs font-bold text-gray-400 hover:text-white"
                 >
                   Unit: °{unit}
                 </button>
                 <button 
                   onClick={() => setShowHumidity(!showHumidity)}
                   className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${showHumidity ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-gray-900 text-gray-500 border border-white/10'}`}
                 >
                   {showHumidity ? 'Showing Humidity' : 'Humidity Hidden'}
                 </button>
              </div>
            </div>

            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={history}>
                  <defs>
                    <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis 
                    dataKey="timestamp" 
                    stroke="#475569" 
                    fontSize={10} 
                    tickFormatter={(str) => {
                      try {
                        const d = new Date(str);
                        return isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      } catch { return ''; }
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis yAxisId="left" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '1rem', color: '#fff' }}
                    labelFormatter={(label) => {
                      try {
                        const d = new Date(label);
                        return isNaN(d.getTime()) ? 'Invalid Date' : d.toLocaleString();
                      } catch { return 'Invalid Date'; }
                    }}
                  />
                  <Area yAxisId="left" type="monotone" dataKey="temperature" stroke="#06b6d4" strokeWidth={4} fill="url(#tempGradient)" />
                  {showHumidity && (
                    <Bar yAxisId="right" dataKey="humidity" fill="#3b82f6" opacity={0.3} radius={[4, 4, 0, 0]} barSize={20} />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex justify-end gap-4">
             <button 
               onClick={exportCSV}
               className="flex items-center gap-2 px-8 py-4 bg-gray-900 border border-white/10 rounded-2xl text-white font-bold hover:bg-gray-800 transition-all"
             >
               <Download size={20} /> Export CSV
             </button>
             <button className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-cyan-600 to-blue-700 text-white font-bold rounded-2xl shadow-xl shadow-cyan-900/20 hover:scale-105 transition-all">
               <Camera size={20} /> Snapshot
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SensorGraphModal;
