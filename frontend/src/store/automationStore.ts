import { create } from 'zustand';
import api from '../services/api';

interface Automation {
  id: string;
  name: string;
  triggerDeviceId: string;
  triggerCondition: any;
  actionDeviceId: string;
  actionData: any;
  enabled: boolean;
}

interface AutomationState {
  automations: Automation[];
  fetchAutomations: () => Promise<void>;
  addAutomation: (automation: Partial<Automation>) => Promise<void>;
  updateAutomation: (id: string, automation: Partial<Automation>) => Promise<void>;
  deleteAutomation: (id: string) => Promise<void>;
}

export const useAutomationStore = create<AutomationState>((set, get) => ({
  automations: [],
  fetchAutomations: async () => {
    try {
      const { data } = await api.get('/automations');
      set({ automations: data.automations || [] });
    } catch (e) {
      console.error('Failed to fetch automations', e);
    }
  },
  addAutomation: async (automation) => {
    try {
      await api.post('/automations', automation);
      get().fetchAutomations();
    } catch (e) {
      console.error('Failed to add automation', e);
    }
  },
  updateAutomation: async (id, automation) => {
    try {
      await api.put(`/automations/${id}`, automation);
      get().fetchAutomations();
    } catch (e) {
      console.error('Failed to update automation', e);
    }
  },
  deleteAutomation: async (id) => {
    try {
      await api.delete(`/automations/${id}`);
      get().fetchAutomations();
    } catch (e) {
      console.error('Failed to delete automation', e);
    }
  }
}));
