import { create } from 'zustand';
import api from '../services/api';

interface DeviceState {
  devices: any[];
  fetchDevices: () => Promise<void>;
  controlDevice: (id: string, command: string, value: any) => Promise<void>;
  websocketUpdateDevice: (deviceData: any) => void;
  assignToRoom: (id: string, roomId: string | null) => Promise<void>;
  removeDevice: (id: string) => Promise<void>;
}

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: [],
  fetchDevices: async () => {
    try {
      const { data } = await api.get('/devices');
      set({ devices: data.devices || [] });
    } catch(e: any) { 
      console.error('[Store Error] fetchDevices failed:', e);
    }
  },
  controlDevice: async (id, command, value) => {
    try {
      // Optimistic update
      const currentDevices = get().devices;
      set({ devices: currentDevices.map(d => {
        if (d.id === id) {
          const currentState = d.currentState ? (typeof d.currentState === 'string' ? JSON.parse(d.currentState) : d.currentState) : {};
          return { ...d, currentState: JSON.stringify({ ...currentState, [command]: value }) };
        }
        return d;
      })});
      
      await api.post(`/devices/${id}/control`, { command, value });
    } catch(e) { console.error(e); get().fetchDevices(); }
  },
  assignToRoom: async (id, roomId) => {
    try {
      set(state => ({
        devices: state.devices.map(d => d.id === id ? { ...d, roomId } : d)
      }));
      await api.patch(`/devices/${id}`, { roomId });
    } catch(e) { console.error(e); get().fetchDevices(); }
  },
  removeDevice: async (id) => {
    try {
      set(state => ({
        devices: state.devices.filter(d => d.id !== id)
      }));
      await api.delete(`/devices/${id}`);
    } catch(e) { console.error(e); get().fetchDevices(); }
  },
  websocketUpdateDevice: (deviceData) => {
    set(state => ({
      devices: state.devices.map(d => d.id === deviceData.id ? { ...d, currentState: JSON.stringify(deviceData.currentState) } : d)
    }));
  }
}));
