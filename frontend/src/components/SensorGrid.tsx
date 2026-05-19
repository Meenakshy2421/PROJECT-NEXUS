import React, { useState } from 'react';
import SensorCard from './SensorCard';
import SensorDetailsModal from './SensorDetailsModal';

interface SensorGridProps {
  devices: any[];
}

const SensorGrid: React.FC<SensorGridProps> = ({ devices }) => {
  const [filter, setFilter] = useState('all');
  const [selectedSensor, setSelectedSensor] = useState<any>(null);

  const sensors = devices.filter(d => ['contact', 'motion', 'sensor', 'smoke', 'water', 'mcs', 'pir', 'wsdcg'].includes(d.type));
  
  const filteredSensors = sensors.filter(s => {
    if (filter === 'all') return true;
    if (filter === 'motion') return s.type === 'motion' || s.type === 'pir';
    if (filter === 'contact') return s.type === 'contact' || s.type === 'mcs';
    if (filter === 'sensor') return s.type === 'sensor' || s.type === 'wsdcg';
    return s.type === filter;
  });

  const categories = [
    { id: 'all', label: 'All Sensors' },
    { id: 'motion', label: 'Motion' },
    { id: 'contact', label: 'Contact' },
    { id: 'sensor', label: 'Environment' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex bg-gray-900/50 backdrop-blur-md p-1.5 rounded-2xl border border-white/5">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={`px-6 py-2.5 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${
                filter === cat.id 
                ? 'bg-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
                : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <div className="text-[10px] text-gray-500 font-black uppercase tracking-widest">
          {filteredSensors.length} Sensors Online
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredSensors.map(sensor => (
          <SensorCard 
            key={sensor.id} 
            device={sensor} 
          />
        ))}
        {filteredSensors.length === 0 && (
          <div className="col-span-full py-20 text-center border-2 border-dashed border-gray-800 rounded-[2.5rem]">
            <p className="text-gray-600 font-medium">No sensors found in this category.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SensorGrid;
