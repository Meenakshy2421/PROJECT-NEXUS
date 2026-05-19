import { create } from 'zustand';
import api from '../services/api';

interface RoomState {
  rooms: any[];
  activeRoomId: string | null;
  loading: boolean;
  fetchRooms: () => Promise<void>;
  setActiveRoom: (id: string | null) => void;
  createRoom: (name: string) => Promise<void>;
  deleteRoom: (id: string) => Promise<void>;
}

export const useRoomStore = create<RoomState>((set) => ({
  rooms: [],
  activeRoomId: null,
  loading: true,
  fetchRooms: async () => {
    try {
      const { data } = await api.get('/rooms');
      set({ rooms: data.rooms, loading: false });
    } catch(e) { console.error(e); set({ loading: false }); }
  },
  setActiveRoom: (id) => set({ activeRoomId: id }),
  createRoom: async (name) => {
    try {
      await api.post('/rooms', { name });
      const { data } = await api.get('/rooms');
      set({ rooms: data.rooms });
    } catch(e) { console.error(e); }
  },
  deleteRoom: async (id) => {
    try {
      await api.delete(`/rooms/${id}`);
      set((state) => ({
        rooms: state.rooms.filter(r => r.id !== id),
        activeRoomId: state.activeRoomId === id ? null : state.activeRoomId
      }));
    } catch(e) { console.error(e); }
  }
}));
