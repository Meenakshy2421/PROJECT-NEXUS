import React, { useState } from 'react';
import { 
  Thermometer, Droplets, Battery, Clock, Activity, 
  DoorOpen, DoorClosed, User, UserCheck, 
  Zap, History, AlertCircle, Bell
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SensorGraphModal from './SensorGraphModal';

interface SensorCardProps {
  device: any;
}

const SensorCard: React.FC<SensorCardProps> = ({ device }) => {
  const [showModal, setShowModal] = useState(false);
  
  let statusArray: any[] = [];
  try {
    const rawState = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState;
    statusArray = Array.isArray(rawState) ? rawState : [];
  } catch(e) {}

  const getValue = (code: string) => statusArray.find(s => s.code === code)?.value;

  // 1. Determine Sensor Category
  const isEnv = ['sensor', 'temp_humid', 'wsdcg'].includes(device.type);
  const isContact = ['contact', 'mcs'].includes(device.type);
  const isMotion = ['motion', 'pir'].includes(device.type);

  // 2. Extract Values
  const rawTemp = getValue('va_temperature') ?? getValue('temperature_current') ?? getValue('temperature');
  const temp = (rawTemp !== undefined && rawTemp !== null) ? Number(rawTemp) : NaN;
  const hum = getValue('va_humidity') ?? getValue('humidity_value') ?? getValue('humidity');
  
  const isDoorOpen = getValue('doorcontact_state') === true || getValue('contact_state') === true;
  const isMotionDetected = getValue('pir') === 'pir' || getValue('presence_state') === 'presence';
  
  const batt = getValue('battery_percentage') ?? getValue('battery') ?? 100;

  // 3. UI Helpers
  const formatTime = (dateStr: string) => {
    if (!dateStr) return 'Never';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Unknown';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch(e) { return 'Unknown'; }
  };

  const getComfortStatus = (t: number, h: number) => {
    if (isNaN(t) || isNaN(h)) return null;
    if (t > 30) return { label: 'Too Hot', color: 'bg-red-500/20 text-red-400' };
    if (t < 18) return { label: 'Too Cold', color: 'bg-blue-500/20 text-blue-400' };
    if (h > 70) return { label: 'Too Humid', color: 'bg-purple-500/20 text-purple-400' };
    if (t >= 20 && t <= 25 && h >= 40 && h <= 60) return { label: 'Comfortable', color: 'bg-green-500/20 text-green-400' };
    return { label: 'Moderate', color: 'bg-gray-500/20 text-gray-400' };
  };

  const comfort = isEnv ? getComfortStatus(temp, Number(hum)) : null;

  return (
    <>
      <div 
        onClick={() => setShowModal(true)}
        className="bg-gray-900 border border-gray-800 rounded-[2.5rem] p-6 hover:border-cyan-500/50 transition-all group cursor-pointer relative overflow-hidden shadow-2xl"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6 gap-2">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className={`p-3 rounded-2xl transition-all shrink-0 ${
                (isMotion && isMotionDetected) || (isContact && isDoorOpen) 
                ? 'bg-orange-500/20 text-orange-400' 
                : 'bg-gray-800 text-cyan-400 group-hover:bg-cyan-500/10'
              }`}>
                {isEnv && <Activity size={24} />}
                {isContact && (isDoorOpen ? <DoorOpen size={24} /> : <DoorClosed size={24} />)}
                {isMotion && (isMotionDetected ? <UserCheck size={24} className="animate-pulse" /> : <User size={24} />)}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-white truncate text-sm">{device.name}</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                   <div className={`w-1.5 h-1.5 rounded-full ${device.isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
                   <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest">{device.isOnline ? 'Online' : 'Offline'}</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-end gap-2 shrink-0">
                {comfort && (
                    <div className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-white/5 ${comfort.color}`}>
                       {comfort.label}
                    </div>
                )}
                {!isEnv && (
                    <div className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-white/5 ${
                        (isContact && isDoorOpen) || (isMotion && isMotionDetected)
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-green-500/20 text-green-400'
                    }`}>
                        {isContact ? (isDoorOpen ? 'OPEN' : 'CLOSED') : (isMotionDetected ? 'MOTION' : 'IDLE')}
                    </div>
                )}
                {batt < 20 && (
                    <div className="flex items-center gap-1 text-red-500 animate-pulse">
                        <Battery size={12} />
                        <span className="text-[9px] font-bold">Low</span>
                    </div>
                )}
            </div>
          </div>

          {/* Type-Specific Content */}
          <div className="min-h-[80px]">
            {isEnv && (
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                    <div className="flex items-center gap-2 text-gray-500">
                       <Thermometer size={14} />
                       <span className="text-[10px] font-bold uppercase tracking-widest">Temp</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                       <span className={`text-4xl font-black tracking-tighter ${temp > 28 ? 'text-orange-400' : 'text-white'}`}>
                          {isNaN(temp) ? '--' : temp.toFixed(1)}
                       </span>
                       <span className="text-xl font-bold text-gray-600">°C</span>
                    </div>
                 </div>
                 <div className="space-y-1">
                    <div className="flex items-center gap-2 text-gray-500">
                       <Droplets size={14} />
                       <span className="text-[10px] font-bold uppercase tracking-widest">Hum</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                       <span className="text-4xl font-black tracking-tighter text-blue-400">{hum ?? '--'}</span>
                       <span className="text-xl font-bold text-gray-600">%</span>
                    </div>
                 </div>
              </div>
            )}

            {(isContact || isMotion) && (
              <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl">
                 <div className="space-y-1">
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                       {isContact ? 'Door Status' : 'Motion Status'}
                    </div>
                    <div className="text-2xl font-black text-white">
                       {isContact ? (isDoorOpen ? 'Open Now' : 'Secured') : (isMotionDetected ? 'Detecting' : 'No Motion')}
                    </div>
                 </div>
                 <div className={`p-3 rounded-xl ${
                    (isContact && isDoorOpen) || (isMotion && isMotionDetected) 
                    ? 'bg-red-500/20 text-red-400' 
                    : 'bg-green-500/20 text-green-400'
                 }`}>
                    {isContact ? <AlertCircle size={20} /> : <Zap size={20} />}
                 </div>
              </div>
            )}
          </div>

          <div className="flex justify-between items-center pt-4 mt-4 border-t border-white/5">
             <div className="flex items-center gap-2 text-gray-500">
                <Clock size={12} />
                <span className="text-[9px] font-medium">
                    {isContact ? 'Last Opened: ' : isMotion ? 'Last Motion: ' : 'Updated: '}
                    {formatTime(device.lastSeen)}
                </span>
             </div>
             <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                    <Battery size={12} className={batt < 20 ? 'text-red-500' : 'text-gray-500'} />
                    <span className="text-[10px] font-bold text-gray-500">{batt}%</span>
                </div>
                <div className="flex items-center gap-1">
                   <Link 
                     to={`/sensors/${device.id}/settings`}
                     onClick={(e) => e.stopPropagation()}
                     className="p-2 hover:bg-white/5 rounded-xl transition-all text-gray-400 hover:text-red-400"
                     title="Alarm Settings"
                   >
                      <Bell size={16} />
                   </Link>
                   <button className="p-2 hover:bg-white/5 rounded-xl transition-all text-gray-400 hover:text-cyan-400">
                      <History size={16} />
                   </button>
                </div>
             </div>
          </div>
        </div>
      </div>

      {showModal && (
        <SensorGraphModal 
          device={device} 
          onClose={() => setShowModal(false)} 
        />
      )}
    </>
  );
};

export default SensorCard;
