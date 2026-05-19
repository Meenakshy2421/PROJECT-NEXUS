import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Play, Plus, Trash2 } from 'lucide-react';

const Scenes: React.FC = () => {
  const [scenes, setScenes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { isDarkMode } = useAuthStore.getState().user ? { isDarkMode: true } : { isDarkMode: false }; // Fallback logic if needed, but App.tsx handles ProtectedRoute
  // Actually, ProtectedRoute already handles the outer div, so I should just remove the forced bg/text here.

  useEffect(() => {
    fetchScenes();
  }, []);

  const fetchScenes = async () => {
    try {
      const { data } = await api.get('/scenes');
      setScenes(data.scenes);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const activateScene = async (id: string) => {
    try {
      await api.post(`/scenes/${id}/activate`);
      // Alert could be handled better in a real app (e.g., toast), MVP uses native
      alert('Scene Activated!');
    } catch (e) { console.error('Failed to activate scene', e); }
  };

  const deleteScene = async (id: string) => {
    try {
      await api.delete(`/scenes/${id}`);
      fetchScenes();
    } catch (e) { console.error('Failed to delete scene', e); }
  };

  const createDummyScene = async () => {
    try {
      await api.post('/scenes', {
        name: 'Movie Time',
        icon: 'popcorn',
        actions: [
          // This should match a real device ID, using a dummy for now. The user will edit via real UI later.
          { deviceId: '123', command: 'switch', value: false } 
        ]
      });
      fetchScenes();
    } catch (e) { console.error('Failed to create scene', e); }
  };

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
            Automations & Scenes
          </h1>
          <button onClick={createDummyScene} className="flex items-center space-x-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors">
            <Plus size={20} />
            <span>New Scene</span>
          </button>
        </div>

        {loading ? (
          <div className="text-gray-400">Loading scenes...</div>
        ) : scenes.length === 0 ? (
          <div className="text-center py-20 bg-gray-900 rounded-xl border border-gray-800">
            <h3 className="text-xl font-medium text-gray-300 mb-2">No scenes created</h3>
            <p className="text-gray-500">Create a scene to control multiple devices with one tap.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {scenes.map(scene => (
              <div key={scene.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-cyan-500/50 p-6 rounded-2xl transition-all shadow-lg group">
                <div className="flex justify-between flex-start mb-6">
                  <div className="p-3 bg-gray-50 dark:bg-gray-950 rounded-xl text-cyan-500">
                    <Play size={24} />
                  </div>
                  <button onClick={() => deleteScene(scene.id)} className="text-gray-600 hover:text-red-400 p-2 transition-colors">
                    <Trash2 size={20} />
                  </button>
                </div>
                <h3 className="font-bold text-xl text-gray-900 dark:text-white">{scene.name}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{JSON.parse(scene.actions || '[]').length} Actions</p>
                
                <button 
                  onClick={() => activateScene(scene.id)} 
                  className="mt-6 w-full py-4 bg-gray-100 dark:bg-gray-800 group-hover:bg-cyan-500 group-hover:text-white text-gray-700 dark:text-gray-300 rounded-xl font-bold transition-all"
                >
                  Activate Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Scenes;
