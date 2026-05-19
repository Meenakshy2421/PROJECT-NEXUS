import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Calendar, Plus, Trash2, Power } from 'lucide-react';

const Schedules: React.FC = () => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      const { data } = await api.get('/schedules');
      setSchedules(data.schedules);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const toggleSchedule = async (schedule: any) => {
    try {
      await api.put(`/schedules/${schedule.id}`, { ...schedule, enabled: !schedule.enabled });
      fetchSchedules();
    } catch (e) { console.error('Failed to toggle schedule', e); }
  };

  const deleteSchedule = async (id: string) => {
    try {
      await api.delete(`/schedules/${id}`);
      fetchSchedules();
    } catch (e) { console.error('Failed to delete schedule', e); }
  };

  const createDummySchedule = async () => {
    try {
      await api.post('/schedules', {
        name: 'Morning Lights',
        deviceId: '123', // dummy device ID for MVP representation
        action: { command: 'switch', value: true },
        cronExpression: '0 7 * * *', // 7 AM every day
        enabled: true
      });
      fetchSchedules();
    } catch (e) { console.error('Failed to create schedule', e); }
  };

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
            Schedules & Timers
          </h1>
          <button onClick={createDummySchedule} className="flex items-center space-x-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors">
            <Plus size={20} />
            <span>New Schedule</span>
          </button>
        </div>

        {loading ? (
          <div className="text-gray-400">Loading schedules...</div>
        ) : schedules.length === 0 ? (
          <div className="text-center py-20 bg-gray-900 rounded-xl border border-gray-800">
            <h3 className="text-xl font-medium text-gray-300 mb-2">No schedules set</h3>
            <p className="text-gray-500">Automate your devices based on the time of day.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map(schedule => (
              <div key={schedule.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6 rounded-2xl flex flex-col md:flex-row justify-between md:items-center shadow-lg transition-all hover:border-cyan-500/30">
                <div className="flex items-center space-x-5 mb-4 md:mb-0">
                  <div className="p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-blue-500">
                    <Calendar size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-gray-900 dark:text-white">{schedule.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-950 px-2 py-1 rounded-lg inline-block mt-2 border border-gray-200 dark:border-gray-800">
                      Cron: {schedule.cronExpression}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-6">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-400 mr-2">{schedule.enabled ? 'Active' : 'Paused'}</span>
                    <button 
                      onClick={() => toggleSchedule(schedule)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${schedule.enabled ? 'bg-cyan-500' : 'bg-gray-700'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${schedule.enabled ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                  
                  <button onClick={() => deleteSchedule(schedule.id)} className="text-gray-600 hover:text-red-400 p-2 transition-colors">
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Schedules;
