import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
  { time: '00:00', active: 2 },
  { time: '04:00', active: 1 },
  { time: '08:00', active: 5 },
  { time: '12:00', active: 3 },
  { time: '16:00', active: 7 },
  { time: '20:00', active: 12 },
  { time: '24:00', active: 4 },
];

const AnalyticsChart: React.FC = () => {
  return (
    <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl shadow-lg mt-8 hidden md:block w-full h-[300px]">
      <h3 className="text-gray-300 font-semibold mb-6 flex items-center">
        <span className="w-2 h-2 rounded-full bg-cyan-500 mr-2" />
        Daily Device Activity (24h)
      </h3>
      <ResponsiveContainer width="100%" height="80%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
          <XAxis dataKey="time" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '0.5rem' }}
            itemStyle={{ color: '#06b6d4' }}
          />
          <Area type="monotone" dataKey="active" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorActive)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AnalyticsChart;
