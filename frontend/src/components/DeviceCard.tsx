import React, { useState } from 'react';
import { useDeviceStore } from '../store/deviceStore';
import { useRoomStore } from '../store/roomStore';
import { Power, Lightbulb, Thermometer, Box, Settings, Trash2 } from 'lucide-react';
import LightControlModal from './LightControlModal';
import SensorGraphModal from './SensorGraphModal';

interface DeviceCardProps {
  device: any;
}

const DeviceCard: React.FC<DeviceCardProps> = ({ device }) => {
  const { controlDevice, assignToRoom, removeDevice } = useDeviceStore();
  const { rooms } = useRoomStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSensorModalOpen, setIsSensorModalOpen] = useState(false);
  
  let currentState: any = {};
  try {
    currentState = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState;
  } catch(e) {}

  const isOn = currentState?.switch_led || currentState?.switch || currentState?.power || false;

  const togglePower = (e: React.MouseEvent) => {
    e.stopPropagation();
    const command = (device.type === 'dj' || device.type === 'light') ? 'switch_led' : 'switch';
    controlDevice(device.id, command, !isOn);
  };

  const getDeviceIcon = () => {
    switch (device.type) {
      case 'dj':
      case 'light': 
        return <Lightbulb size={24} className={isOn ? 'text-yellow-400' : 'text-gray-500'} />;
      case 'wk': 
      case 'temp_humid':
      case 'sensor':
        return <Thermometer size={24} className={isOn ? 'text-orange-400' : 'text-gray-500'} />;
      case 'cz': 
      case 'socket':
      case 'kg':
      case 'switch':
        return <Power size={24} className={isOn ? 'text-green-400' : 'text-gray-500'} />;
      default: 
        return <Box size={24} className="text-gray-500" />;
    }
  };

  return (
    <>
      <div 
        onClick={() => {
          if (device.type === 'dj' || device.type === 'light') {
            setIsModalOpen(true);
          } else if (['sensor', 'temp_humid', 'wsdcg'].includes(device.type)) {
            setIsSensorModalOpen(true);
          }
        }}
        className={`p-4 rounded-xl border transition-all duration-300 group cursor-pointer ${isOn ? 'bg-gray-800 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'bg-gray-900 border-gray-700 hover:border-gray-500'}`}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="p-2 bg-gray-800 rounded-lg group-hover:bg-gray-700 transition-colors">
            {getDeviceIcon()}
          </div>
          <div className="flex items-center space-x-2">
            {(device.type === 'dj' || device.type === 'light') && (
                <button 
                  onClick={(e) => { e.stopPropagation(); setIsModalOpen(true); }}
                  className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded-md transition-all"
                >
                  <Settings size={16} />
                </button>
            )}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Are you sure you want to remove ${device.name}?`)) {
                  removeDevice(device.id);
                }
              }}
              className="p-1.5 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-md transition-all"
              title="Remove Device"
            >
              <Trash2 size={16} />
            </button>
            <div className={`w-2 h-2 rounded-full ${device.isOnline ? 'bg-green-500' : 'bg-red-500'}`} title={device.isOnline ? 'Online' : 'Offline'} />
            <button 
              onClick={togglePower}
              className={`w-10 h-6 rounded-full transition-colors relative ${isOn ? 'bg-cyan-500' : 'bg-gray-700'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${isOn ? 'left-5' : 'left-1'}`} />
            </button>
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-gray-100 truncate" title={device.name}>{device.name}</h3>
          
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Room:</span>
            <select 
              value={device.roomId || ''} 
              onChange={(e) => assignToRoom(device.id, e.target.value || null)}
              onClick={(e) => e.stopPropagation()}
              className="bg-transparent text-xs text-cyan-400 font-medium focus:outline-none cursor-pointer hover:text-cyan-300 transition-colors"
            >
              <option value="" className="bg-gray-900 text-gray-400">Unassigned</option>
              {rooms.map(r => (
                <option key={r.id} value={r.id} className="bg-gray-900 text-white">{r.name}</option>
              ))}
            </select>
          </div>

          <p className="text-sm text-gray-400 mt-1">{device.isOnline ? (isOn ? 'On' : 'Off') : 'Offline'}</p>
        </div>
      </div>

      {isModalOpen && (
        <LightControlModal 
          device={device} 
          onClose={() => setIsModalOpen(false)} 
        />
      )}

      {isSensorModalOpen && (
        <SensorGraphModal 
          device={device} 
          onClose={() => setIsSensorModalOpen(false)} 
        />
      )}
    </>
  );
};

export default DeviceCard;
