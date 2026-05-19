import React, { useEffect } from 'react';
import { useRoomStore } from '../store/roomStore';
import { Plus, X, Pencil, Check } from 'lucide-react';
import api from '../services/api';

const RoomSelector: React.FC = () => {
  const { rooms, activeRoomId, setActiveRoom, createRoom, fetchRooms, loading } = useRoomStore();
  const [isAdding, setIsAdding] = React.useState(false);
  const [newRoomName, setNewRoomName] = React.useState('');

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newRoomName.trim()) {
      await createRoom(newRoomName.trim());
      setNewRoomName('');
      setIsAdding(false);
    }
  };

  const handleDeleteRoom = async (e: React.MouseEvent, roomId: string) => {
    e.stopPropagation();
    if (window.confirm('Delete this room? Devices will be unassigned.')) {
        try {
            await api.delete(`/rooms/${roomId}`);
            fetchRooms();
            if (activeRoomId === roomId) setActiveRoom(null);
        } catch(e) { console.error('Failed to delete room'); }
    }
  };

  if (loading && rooms.length === 0) return (
    <div className="flex gap-2">
        {[1,2,3].map(i => <div key={i} className="h-10 w-24 animate-pulse bg-gray-900 rounded-full border border-gray-800" />)}
    </div>
  );

  return (
    <div className="flex items-center space-x-2 overflow-x-auto pb-2 no-scrollbar scroll-smooth">
      <button
        onClick={() => setActiveRoom(null)}
        className={`px-5 py-2 rounded-xl whitespace-nowrap font-bold text-[10px] uppercase tracking-widest transition-all duration-300 border ${
          activeRoomId === null 
            ? 'bg-gray-800 border-cyan-500/50 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]' 
            : 'bg-transparent border-transparent text-gray-500 hover:text-gray-300'
        }`}
      >
        All Devices
      </button>

      {rooms.map(room => (
        <div key={room.id} className="relative group flex-shrink-0">
            <button
              onClick={() => setActiveRoom(room.id)}
              className={`px-5 py-2 rounded-xl whitespace-nowrap font-bold text-[10px] uppercase tracking-widest transition-all duration-300 border ${
                activeRoomId === room.id 
                  ? 'bg-gray-800 border-cyan-500/50 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]' 
                  : 'bg-transparent border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              {room.name}
            </button>
            <button 
                onClick={(e) => handleDeleteRoom(e, room.id)}
                className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600 z-10"
            >
                <X size={10} strokeWidth={4} />
            </button>
        </div>
      ))}

      <div className="w-px h-4 bg-white/5 mx-2 shrink-0" />

      {isAdding ? (
        <form onSubmit={handleAddRoom} className="flex items-center bg-gray-900/50 border border-cyan-500/30 rounded-xl px-1.5 animate-in fade-in zoom-in duration-200">
          <input
            autoFocus
            type="text"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="Room Name..."
            className="bg-transparent border-none text-white px-3 py-1.5 text-[10px] font-bold w-28 focus:outline-none placeholder:text-gray-600"
            onBlur={() => !newRoomName && setIsAdding(false)}
          />
          <button type="submit" className="p-1 text-cyan-400 hover:text-cyan-300 transition-colors">
            <Check size={14} />
          </button>
        </form>
      ) : (
        <button 
          onClick={() => setIsAdding(true)}
          className="px-4 py-2 bg-transparent text-gray-600 hover:text-cyan-500 transition-all flex items-center gap-1.5 group shrink-0"
        >
          <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
          <span className="text-[10px] font-black uppercase tracking-widest">New Room</span>
        </button>
      )}
    </div>
  );
};

export default RoomSelector;

