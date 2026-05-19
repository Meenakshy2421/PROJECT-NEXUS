import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { 
  ArrowLeft, Bell, AlertTriangle, Thermometer, 
  Clock, RefreshCw, Save, Check, 
  Info, Activity, AlertCircle, Settings
} from 'lucide-react';

interface AlarmSettings {
  highThreshold: number;
  highHighThreshold: number;
  lowThreshold: number;
  lowLowThreshold: number;
  rateOfChange: number;
  duration: number;
  cooldown: number;
}

console.log('SensorAlarmSettings file loaded');

const SensorAlarmSettings: React.FC = () => {
  console.log('SensorAlarmSettings component rendering');
  const { deviceId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [device, setDevice] = useState<any>(null);
  const [settings, setSettings] = useState<AlarmSettings>({
    highThreshold: 35,
    highHighThreshold: 45,
    lowThreshold: 10,
    lowLowThreshold: 0,
    rateOfChange: 5,
    duration: 5,
    cooldown: 10
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!deviceId) return;
      try {
        setLoading(true);
        setError(null);
        
        const [devRes, setRes] = await Promise.all([
          api.get(`/devices/${deviceId}`),
          api.get(`/sensors/${deviceId}/settings`)
        ]);
        
        if (devRes.data?.device) {
           setDevice(devRes.data.device);
        }
        if (setRes.data?.settings) {
          setSettings(setRes.data.settings);
        }
      } catch (err: any) {
        console.error('Failed to fetch settings', err);
        setError(err.response?.data?.error || 'Failed to load sensor configuration');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [deviceId]);

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.post(`/sensors/${deviceId}/settings`, settings);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to save settings', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="w-12 h-12 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950 p-6 text-white">
        <div className="bg-red-500/10 border border-red-500/20 p-8 rounded-[2rem] max-w-md w-full text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Error Loading Settings</h2>
          <p className="text-gray-400 mb-6">{error}</p>
          <button onClick={() => navigate(-1)} className="w-full py-3 bg-gray-900 rounded-xl font-bold">Go Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-3 bg-white/5 rounded-2xl border border-white/5">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-3xl font-black">Alarm <span className="text-red-500">Settings</span></h1>
              <p className="text-gray-500">{device?.name || 'Loading...'}</p>
            </div>
          </div>
          
          <button
            onClick={handleSave}
            disabled={saving}
            className={`flex items-center gap-2 px-8 py-3 rounded-2xl font-bold transition-all ${
              success ? 'bg-green-500' : 'bg-cyan-600'
            }`}
          >
            {saving ? <RefreshCw className="animate-spin" size={18} /> : success ? <Check size={18} /> : <Save size={18} />}
            {saving ? 'Saving...' : success ? 'Saved!' : 'Save Changes'}
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <div className="bg-gray-900/50 p-8 rounded-[2rem] border border-white/5">
              <div className="flex items-center gap-3 mb-6">
                 <Thermometer className="text-orange-500" />
                 <h2 className="text-xl font-bold">Heat Thresholds</h2>
              </div>
              <div className="space-y-6">
                 <div>
                    <div className="flex justify-between mb-2">
                       <label className="text-xs font-bold text-gray-500">HIGH WARNING</label>
                       <span className="font-bold">{settings.highThreshold}°C</span>
                    </div>
                    <input type="range" min="20" max="60" value={settings.highThreshold} onChange={(e) => setSettings({...settings, highThreshold: Number(e.target.value)})} className="w-full accent-orange-500" />
                 </div>
                 <div>
                    <div className="flex justify-between mb-2">
                       <label className="text-xs font-bold text-red-500">CRITICAL HIGH</label>
                       <span className="font-bold text-red-500">{settings.highHighThreshold}°C</span>
                    </div>
                    <input type="range" min="30" max="80" value={settings.highHighThreshold} onChange={(e) => setSettings({...settings, highHighThreshold: Number(e.target.value)})} className="w-full accent-red-500" />
                 </div>
              </div>
           </div>

           <div className="bg-gray-900/50 p-8 rounded-[2rem] border border-white/5">
              <div className="flex items-center gap-3 mb-6">
                 <AlertTriangle className="text-blue-500" />
                 <h2 className="text-xl font-bold">Cold Thresholds</h2>
              </div>
              <div className="space-y-6">
                 <div>
                    <div className="flex justify-between mb-2">
                       <label className="text-xs font-bold text-gray-500">LOW WARNING</label>
                       <span className="font-bold">{settings.lowThreshold}°C</span>
                    </div>
                    <input type="range" min="-10" max="20" value={settings.lowThreshold} onChange={(e) => setSettings({...settings, lowThreshold: Number(e.target.value)})} className="w-full accent-blue-400" />
                 </div>
                 <div>
                    <div className="flex justify-between mb-2">
                       <label className="text-xs font-bold text-blue-500">CRITICAL LOW</label>
                       <span className="font-bold text-blue-500">{settings.lowLowThreshold}°C</span>
                    </div>
                    <input type="range" min="-20" max="10" value={settings.lowLowThreshold} onChange={(e) => setSettings({...settings, lowLowThreshold: Number(e.target.value)})} className="w-full accent-blue-600" />
                 </div>
              </div>
           </div>

           <div className="bg-gray-900/50 p-8 rounded-[2rem] border border-white/5 md:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                 <Clock className="text-cyan-500" />
                 <h2 className="text-xl font-bold">Timing & Alerts</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                 <div>
                    <label className="text-xs font-bold text-gray-500 block mb-2">ALARM DURATION (MIN)</label>
                    <input type="number" value={settings.duration} onChange={(e) => setSettings({...settings, duration: Number(e.target.value)})} className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 w-full outline-none" />
                 </div>
                 <div>
                    <label className="text-xs font-bold text-gray-500 block mb-2">COOLDOWN (MIN)</label>
                    <input type="number" value={settings.cooldown} onChange={(e) => setSettings({...settings, cooldown: Number(e.target.value)})} className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 w-full outline-none" />
                 </div>
                 <div>
                    <label className="text-xs font-bold text-gray-500 block mb-2">RATE OF CHANGE (°C/10M)</label>
                    <input type="number" value={settings.rateOfChange} onChange={(e) => setSettings({...settings, rateOfChange: Number(e.target.value)})} className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 w-full outline-none" />
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default SensorAlarmSettings;
