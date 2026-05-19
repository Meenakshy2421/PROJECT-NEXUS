import React, { useState } from 'react';
import { useDeviceStore } from '../store/deviceStore';
import { Thermometer, Droplets, Battery, Lock, Unlock, Clock, Zap, Menu, Bell, UserCircle, Settings, ChevronLeft, ChevronRight, Eye, EyeOff, Activity } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import Room3DView from './Room3DView';

const RoomDashboard = ({ room, devices = [], onBack, onToggleSidebar }) => {
  const { controlDevice } = useDeviceStore();
  const { user } = useAuthStore();
  const [showControls, setShowControls] = useState(true);
  
  const roomName = room?.name || 'BEDROOM';

  const bulbs = devices.filter(d => d.type === 'light' || d.category === 'dj' || d.name.toLowerCase().includes('light') || d.name.toLowerCase().includes('bulb') || d.name.toLowerCase().includes('rgb'));
  const contactSensors = devices.filter(d => d.type === 'contact' || d.category === 'mcs' || d.name.toLowerCase().includes('contact') || d.name.toLowerCase().includes('door'));
  const tempSensors = devices.filter(d => d.type === 'sensor' || d.category === 'wsdcg' || d.name.toLowerCase().includes('temp') || d.name.toLowerCase().includes('terp') || d.name.toLowerCase().includes('climate') || d.name.toLowerCase().includes('humid'));

  const tempSensor = tempSensors[0];
  const contactSensor = contactSensors[0];

  const tempState = tempSensor ? (typeof tempSensor.currentState === 'string' ? JSON.parse(tempSensor.currentState) : tempSensor.currentState) : {};
  const tempVal = tempState?.va_temperature ? (tempState.va_temperature / 10).toFixed(1) : "24.5";
  const humidVal = tempState?.va_humidity ? (tempState.va_humidity / 10).toFixed(0) : "55";
  const tempNum = parseFloat(tempVal);
  let tempGradient = "from-emerald-500/20 to-teal-900/40 border-emerald-500/30 text-emerald-400";
  let comfortText = "Comfortable";
  if (tempNum < 18) { tempGradient = "from-blue-500/20 to-indigo-900/40 border-blue-500/30 text-blue-400"; comfortText = "Too Cold"; }
  else if (tempNum > 30) { tempGradient = "from-red-500/20 to-rose-900/40 border-red-500/30 text-red-400"; comfortText = "Too Hot"; }
  else if (tempNum > 25) { tempGradient = "from-orange-500/20 to-amber-900/40 border-orange-500/30 text-orange-400"; comfortText = "Warm"; }

  const contactState = contactSensor ? (typeof contactSensor.currentState === 'string' ? JSON.parse(contactSensor.currentState) : contactSensor.currentState) : {};
  const isOpen = contactState?.doorcontact_state || false;
  const battery = contactState?.battery_percentage || 85;

  const handleLightToggle = (device, currentState) => {
    const isPowerOn = currentState.switch_led || currentState.switch || currentState.power || false;
    const command = currentState.switch !== undefined ? 'switch' : 'switch_led';
    controlDevice(device.id, command, !isPowerOn);
  };

  const handleBrightness = (device, val) => {
    controlDevice(device.id, 'bright_value_v2', val * 10);
  };

  const executeScene = (sceneType) => {
    if (sceneType === 'night') {
      bulbs.forEach(b => controlDevice(b.id, 'switch_led', false));
    } else if (sceneType === 'reading') {
      if (bulbs[0]) {
        controlDevice(bulbs[0].id, 'switch_led', true);
        controlDevice(bulbs[0].id, 'bright_value_v2', 600);
      }
      if (bulbs[1]) controlDevice(bulbs[1].id, 'switch_led', false);
    } else if (sceneType === 'movie') {
      bulbs.forEach(b => {
        controlDevice(b.id, 'switch_led', true);
        controlDevice(b.id, 'bright_value_v2', 300);
      });
    } else if (sceneType === 'morning') {
      bulbs.forEach(b => {
        controlDevice(b.id, 'switch_led', true);
        controlDevice(b.id, 'bright_value_v2', 1000);
      });
    }
  };

  return (
    <div className="relative w-full font-sans text-white">
      
      {/* ── Top Header Bar ── */}
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-widest">{roomName}</h1>
          <span className="px-3 py-1 bg-green-500/20 text-green-400 text-[10px] font-black uppercase tracking-widest rounded-full border border-green-500/30 animate-pulse">
            Online
          </span>
        </div>
        <button 
          onClick={() => setShowControls(v => !v)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-sm font-bold transition-all duration-300 ${showControls ? 'bg-white/10 border-white/20 text-white hover:bg-red-500/20 hover:border-red-500/30 hover:text-red-400' : 'bg-cyan-500/20 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/30'}`}
          title={showControls ? 'Hide Controls' : 'Show Controls'}
        >
          {showControls ? <EyeOff size={16} /> : <Eye size={16} />}
          <span>{showControls ? 'Hide Info' : 'Show Info'}</span>
        </button>
      </div>

      {/* ── Main Content: 3D view + sidebar ── */}
      <div className="flex gap-6 items-start">

        {/* 3D Diorama — grows to fill available space */}
        <div className="flex-1 min-w-0">
          <Room3DView devices={devices} roomName={roomName} />
        </div>

        {/* Right Sidebar Panel — slides in/out */}
        <div
          className={`shrink-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden ${showControls ? 'w-[380px] opacity-100' : 'w-0 opacity-0'}`}
        >
          <div className="w-[380px] space-y-4">

            {/* Climate & Sensors */}
            <div className="grid grid-cols-2 gap-4">
              {/* Temperature Card */}
              <div className={`relative overflow-hidden rounded-[20px] bg-gradient-to-br ${tempGradient} p-5 shadow-lg border backdrop-blur-xl group`}>
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Thermometer size={40} />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-1.5 mb-2 opacity-80 text-[10px] font-black uppercase tracking-widest">
                    <Thermometer size={12} /> Temperature
                  </div>
                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="text-3xl font-black">{tempVal}</span>
                    <span className="text-base font-bold opacity-60">°C</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold opacity-90">
                      <Droplets size={12} className="text-current" /> Humidity {humidVal}%
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold opacity-90">
                      <Activity size={12} className="text-current" /> {comfortText}
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Sensor Card */}
              <div className={`relative overflow-hidden rounded-[20px] p-5 shadow-lg border backdrop-blur-xl group ${isOpen ? 'bg-red-950/40 border-red-500/30' : 'bg-gray-900/70 border-white/10'}`}>
                <div className="flex items-center gap-1.5 mb-2 opacity-80 text-[10px] font-black uppercase tracking-widest">
                  {isOpen ? <Unlock size={12} /> : <Lock size={12} />} Contact
                </div>
                <h3 className={`text-2xl font-black tracking-wide mb-4 ${isOpen ? 'text-red-400 animate-pulse' : 'text-green-400'}`}>
                  {isOpen ? 'OPEN' : 'CLOSED'}
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
                    <Clock size={11} /> 2 hours ago
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <Battery size={11} className={battery < 20 ? 'text-red-400' : 'text-green-400'} />
                    <div className="flex-1 h-1 bg-black/40 rounded-full overflow-hidden">
                      <div className={`h-full ${battery < 20 ? 'bg-red-500' : 'bg-green-500'}`} style={{width: `${battery}%`}} />
                    </div>
                    <span className="font-bold text-gray-400 text-[10px]">{battery}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Lights Control */}
            <div className="bg-gray-900/70 border border-white/10 rounded-[20px] p-5 backdrop-blur-xl">
              <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4 border-b border-white/5 pb-3">Lights</h2>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {bulbs.slice(0, 2).map((bulb) => {
                  const state = typeof bulb.currentState === 'string' ? JSON.parse(bulb.currentState) : bulb.currentState || {};
                  const isPowerOn = state.switch_led || state.switch || state.power || false;
                  const brightness = state.bright_value_v2 ? Math.round(state.bright_value_v2 / 10) : (isPowerOn ? 100 : 0);
                  return (
                    <div key={bulb.id} className={`p-3 rounded-[14px] border transition-all duration-500 ${isPowerOn ? 'bg-white/5 border-cyan-500/30 shadow-[0_0_16px_rgba(6,182,212,0.1)]' : 'bg-black/40 border-white/5'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5 truncate pr-1">
                          <Zap size={12} className={isPowerOn ? 'text-cyan-400' : 'text-gray-500'} />
                          <h4 className="font-bold text-xs truncate">{bulb.name}</h4>
                        </div>
                        <button
                          onClick={() => handleLightToggle(bulb, state)}
                          className={`w-9 h-4.5 rounded-full transition-colors relative shrink-0 ${isPowerOn ? 'bg-cyan-500' : 'bg-white/10'}`}
                        >
                          <div className={`w-2.5 h-2.5 bg-white rounded-full absolute top-1 transition-all duration-300 ${isPowerOn ? 'left-5' : 'left-1'}`} />
                        </button>
                      </div>
                      <div className="flex justify-between text-[9px] mb-1 font-bold text-gray-500 uppercase">
                        <span>Brightness</span><span className={isPowerOn ? 'text-white' : ''}>{brightness}%</span>
                      </div>
                      <input
                        type="range" min="10" max="100" value={brightness}
                        onChange={(e) => handleBrightness(bulb, parseInt(e.target.value))}
                        disabled={!isPowerOn}
                        className="w-full h-1 bg-black/60 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-40"
                      />
                    </div>
                  );
                })}
              </div>
              <div>
                <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Quick Scenes</h4>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'night', icon: '🌙', label: 'Night' },
                    { id: 'reading', icon: '📖', label: 'Read' },
                    { id: 'movie', icon: '🎬', label: 'Movie' },
                    { id: 'morning', icon: '☀️', label: 'Wake' },
                  ].map(scene => (
                    <button
                      key={scene.id}
                      onClick={() => executeScene(scene.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-lg border border-white/5 transition-all"
                    >
                      <span>{scene.icon}</span> {scene.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-900/70 border border-white/10 rounded-[20px] p-5 backdrop-blur-xl">
              <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4 border-b border-white/5 pb-3">Activity</h2>
              <div className="space-y-3">
                {[
                  { time: '10:30 PM', text: 'Bed Lamp turned ON', color: 'bg-cyan-500' },
                  { time: '10:15 PM', text: 'Temperature dropped to 24.5°C', color: 'bg-blue-500' },
                  { time: '9:00 PM', text: 'Door opened', color: 'bg-red-500' },
                ].map((activity, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="flex flex-col items-center mt-1">
                      <div className={`w-1.5 h-1.5 rounded-full ${activity.color}`} />
                      {i !== 2 && <div className="w-px h-5 bg-white/10 mt-1" />}
                    </div>
                    <div>
                      <p className="text-white text-xs font-medium">{activity.text}</p>
                      <p className="text-gray-500 text-[10px]">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomDashboard;
