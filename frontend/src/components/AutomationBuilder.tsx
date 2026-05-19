import React, { useState } from 'react';
import { useDeviceStore } from '../store/deviceStore';
import { useAutomationStore } from '../store/automationStore';
import { Plus, Trash2, Save, Zap, ArrowRight, Activity, Bell } from 'lucide-react';

const AutomationBuilder: React.FC = () => {
  const { devices } = useDeviceStore();
  const { addAutomation, automations, deleteAutomation } = useAutomationStore();

  const [name, setName] = useState('');
  const [triggerDeviceId, setTriggerDeviceId] = useState('');
  const [triggerKey, setTriggerKey] = useState('pir');
  const [operator, setOperator] = useState('==');
  const [triggerValue, setTriggerValue] = useState('pir');
  
  const [actionDeviceId, setActionDeviceId] = useState('');
  const [actionCommand, setActionCommand] = useState('switch');
  const [actionValue, setActionValue] = useState(true);

  const sensors = devices.filter(d => ['motion', 'contact', 'sensor', 'pir', 'mcs', 'wsdcg'].includes(d.type));
  const actors = devices.filter(d => ['dj', 'cz', 'kg', 'fs', 'light', 'socket', 'switch'].includes(d.type));

  const handleSave = async () => {
    if (!name || !triggerDeviceId || !actionDeviceId) return;
    
    await addAutomation({
      name,
      triggerDeviceId,
      triggerCondition: { key: triggerKey, operator, value: triggerValue },
      actionDeviceId,
      actionData: { command: actionCommand, value: actionValue },
      enabled: true
    });

    setName('');
    alert('Automation saved!');
  };

  const applyTemplate = (template: any) => {
    setName(template.name);
    setTriggerDeviceId(sensors[0]?.id || '');
    setTriggerKey(template.trigger.key);
    setOperator(template.trigger.operator);
    setTriggerValue(template.trigger.value);
    setActionDeviceId(actors[0]?.id || '');
    setActionCommand(template.action.command);
    setActionValue(template.action.value);
  };

  const templates = [
    { 
        name: 'Welcome Home', 
        trigger: { key: 'contact_state', operator: '==', value: 'true' }, 
        action: { command: 'switch', value: true } 
    },
    { 
        name: 'Energy Saver', 
        trigger: { key: 'pir', operator: '==', value: 'none' }, 
        action: { command: 'switch', value: false } 
    },
    { 
        name: 'Freeze Protection', 
        trigger: { key: 'va_temperature', operator: '<', value: '5' }, 
        action: { command: 'switch', value: true } 
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-gray-950 border border-gray-800 rounded-3xl p-8 shadow-2xl">
        <header className="mb-8">
            <h2 className="text-2xl font-black text-white flex items-center gap-3">
                <Zap className="text-yellow-400" fill="currentColor" size={28} />
                Create New Automation
            </h2>
            <p className="text-gray-500 text-sm mt-1">Define smart triggers and actions for your home.</p>
        </header>

        <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
            {templates.map((t, i) => (
                <button 
                    key={i} onClick={() => applyTemplate(t)}
                    className="whitespace-nowrap px-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-cyan-400 hover:border-cyan-500/50 transition-all"
                >
                    + {t.name}
                </button>
            ))}
        </div>

        <div className="space-y-6">
          <div>
            <label className="text-[10px] uppercase tracking-widest font-black text-gray-500 mb-2 block">Automation Name</label>
            <input 
              type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g., Welcome Home Lights"
              className="w-full bg-gray-900 border border-gray-800 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-6 items-center">
            {/* WHEN */}
            <div className="p-6 bg-gray-900/50 border border-gray-800 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500" />
                <div className="flex items-center gap-2 mb-4 text-cyan-400">
                    <Activity size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">When</span>
                </div>
                
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <select 
                          value={triggerDeviceId} onChange={e => setTriggerDeviceId(e.target.value)}
                          className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white"
                      >
                          <option value="">Select Device...</option>
                          {sensors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          {actors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>

                      <select 
                          value={triggerKey} onChange={e => setTriggerKey(e.target.value)}
                          className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white"
                      >
                          <option value="switch">Switch Status</option>
                          <option value="va_temperature">Temperature</option>
                          <option value="va_humidity">Humidity</option>
                          <option value="battery_percentage">Battery Level</option>
                          <option value="pir">Motion State</option>
                          <option value="contact_state">Contact State</option>
                      </select>
                    </div>

                    <div className="flex gap-2">
                        <select 
                            value={operator} onChange={e => setOperator(e.target.value)}
                            className="w-24 bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white"
                        >
                            <option value="==">is</option>
                            <option value="!=">is not</option>
                            <option value=">">greater than</option>
                            <option value="<">less than</option>
                        </select>
                        <input 
                            type="text" value={triggerValue} onChange={e => setTriggerValue(e.target.value)}
                            placeholder="Value (e.g. 25, true, active)"
                            className="flex-1 bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white"
                        />
                    </div>
                </div>
            </div>

            <div className="flex justify-center">
                <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center text-gray-500">
                    <ArrowRight size={20} />
                </div>
            </div>

            {/* THEN */}
            <div className="p-6 bg-gray-900/50 border border-gray-800 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-yellow-500" />
                <div className="flex items-center gap-2 mb-4 text-yellow-500">
                    <Zap size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">Then</span>
                </div>
                
                <div className="space-y-4">
                    <select 
                        value={actionDeviceId} onChange={e => setActionDeviceId(e.target.value)}
                        className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white"
                    >
                        <option value="">Select Device...</option>
                        {actors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>

                    <div className="flex gap-2">
                        <select 
                            value={actionValue ? 'true' : 'false'} onChange={e => setActionValue(e.target.value === 'true')}
                            className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-white"
                        >
                            <option value="true">Turn On</option>
                            <option value="false">Turn Off</option>
                        </select>
                    </div>
                </div>
            </div>
          </div>

          <button 
            onClick={handleSave}
            className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black rounded-xl shadow-xl shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Save size={20} />
            Create Automation
          </button>
        </div>
      </div>

      {/* Existing Automations List */}
      <div className="space-y-4">
        <h3 className="text-sm font-black uppercase tracking-widest text-gray-500 ml-2">Active Automations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {automations.map(auto => (
                <div key={auto.id} className="p-6 bg-gray-900 border border-gray-800 rounded-2xl flex justify-between items-center group">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${auto.enabled ? 'bg-cyan-500/10 text-cyan-400' : 'bg-gray-800 text-gray-500'}`}>
                            <Activity size={20} />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-100">{auto.name}</h4>
                            <p className="text-xs text-gray-500">Triggered by {devices.find(d => d.id === auto.triggerDeviceId)?.name || 'Unknown'}</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => deleteAutomation(auto.id)}
                        className="p-2 text-gray-600 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            ))}
            {automations.length === 0 && (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-800 rounded-3xl">
                    <Bell className="mx-auto text-gray-700 mb-2" size={32} />
                    <p className="text-gray-600 text-sm font-medium">No automations configured yet.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default AutomationBuilder;
