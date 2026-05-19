import React, { useState } from 'react';
import { X, Sun, Thermometer, Palette, Settings, Mic, MicOff } from 'lucide-react';
import { useDeviceStore } from '../store/deviceStore';

interface LightControlModalProps {
  device: any;
  onClose: () => void;
}

const LightControlModal: React.FC<LightControlModalProps> = ({ device, onClose }) => {
  const { controlDevice } = useDeviceStore();
  const [audioActive, setAudioActive] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [volume, setVolume] = useState(0);
  
  let state: any = {};
  try {
    state = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState;
  } catch(e) {}

  const [brightness, setBrightness] = useState(state.bright_value_v2 || 1000);
  const [temp, setTemp] = useState(state.temp_value_v2 || 500);
  const [mode, setMode] = useState(state.work_mode || 'white');

  const stopAudio = () => {
    if (micStream) {
      micStream.getTracks().forEach(track => track.stop());
      setMicStream(null);
    }
    setAudioActive(false);
    setVolume(0);
  };

  const startAudioSync = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStream(stream);
      setAudioActive(true);
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyzer = audioContext.createAnalyser();
      analyzer.fftSize = 256;
      source.connect(analyzer);

      const bufferLength = analyzer.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      let lastPulse = Date.now();
      
      const checkVolume = () => {
        if (!stream.active) return;
        analyzer.getByteFrequencyData(dataArray);
        
        let sum = 0;
        for(let i=0; i<bufferLength; i++) sum += dataArray[i];
        const average = sum / bufferLength;
        setVolume(average);

        // Dramatic Pulse: Color + Intensity
        if (average > 20 && Date.now() - lastPulse > 550) {
           const h = Math.min(300, Math.max(0, 240 - average * 2)); // Blue to Red shift
           const v = Math.min(1000, 300 + average * 7); // Intensity
           
           // Ensure we are in color mode for the first pulse
           if (mode !== 'colour') {
               setMode('colour');
               controlDevice(device.id, 'work_mode', 'colour');
           }

           // Send new color data
           controlDevice(device.id, 'colour_data_v2', JSON.stringify({ h, s: 1000, v }));
           controlDevice(device.id, 'bright_value_v2', Math.round(v));
           
           lastPulse = Date.now();
        } else if (average <= 20 && Date.now() - lastPulse > 800) {
            // Drop to dim state if quiet
            controlDevice(device.id, 'bright_value_v2', 10);
            lastPulse = Date.now();
        }

        if (stream.active) requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err) {
      alert("Microphone access denied or error: " + err);
    }
  };

  const handleBrightnessChange = (val: number) => {
    setBrightness(val);
    controlDevice(device.id, 'bright_value_v2', val);
  };

  const handleTempChange = (val: number) => {
    setTemp(val);
    if (mode !== 'white') {
        setMode('white');
        controlDevice(device.id, 'work_mode', 'white');
    }
    controlDevice(device.id, 'temp_value_v2', val);
  };

  const setModeColor = () => {
      setMode('colour');
      controlDevice(device.id, 'work_mode', 'colour');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm shadow-inner group-modal">
      <div className="bg-gray-900 border border-gray-700 w-full max-w-md rounded-2xl shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="p-6 flex justify-between items-center border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
          <div>
            <h2 className="text-xl font-bold text-white capitalize">{device.name}</h2>
            <p className="text-sm text-gray-400">Advanced Controls</p>
          </div>
          <button onClick={() => { stopAudio(); onClose(); }} className="p-2 hover:bg-gray-800 rounded-full transition-colors text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-8">
           {/* Mic Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-pink-500 uppercase tracking-wider flex items-center">
              <Mic size={14} className="mr-2" /> Sound Reactive Mode
            </h3>
            
            <div className={`p-4 rounded-xl border-2 transition-all duration-500 ${audioActive ? 'bg-pink-500/10 border-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.2)]' : 'bg-gray-800/40 border-gray-700'}`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <div className={`p-3 rounded-full ${audioActive ? 'bg-pink-500 text-white animate-pulse' : 'bg-gray-700 text-gray-400'}`}>
                           {audioActive ? <Mic size={24} /> : <MicOff size={24} />}
                        </div>
                        <div>
                            <p className="text-sm font-bold text-white">Music Sync Pro</p>
                            <p className="text-xs text-gray-400">{audioActive ? "Listening..." : "Light will pulse"}</p>
                        </div>
                    </div>
                    {audioActive && (
                        <div className="flex flex-col items-center mx-2">
                             <span className="text-[10px] text-pink-400 font-bold uppercase mb-1">Signal</span>
                             <div className="w-24 h-4 bg-gray-700 rounded-full overflow-hidden border border-white/10 shadow-[0_0_10px_rgba(236,72,153,0.1)]">
                                <div 
                                    className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all duration-75 shadow-[0_0_15px_rgba(236,72,153,0.5)]"
                                    style={{ width: `${Math.min(100, volume * 1.5)}%` }}
                                />
                             </div>
                        </div>
                    )}
                    <button 
                       onClick={audioActive ? stopAudio : startAudioSync}
                       className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${audioActive ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-pink-600 text-white shadow-lg'}`}
                    >
                        {audioActive ? "Stop" : "Sync Now"}
                    </button>
                </div>
            </div>
          </div>

          {/* Mode Selector */}
          <div className="flex p-1 bg-gray-800 rounded-xl">
            <button 
              onClick={() => { setMode('white'); controlDevice(device.id, 'work_mode', 'white'); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'white' ? 'bg-gray-700 text-white shadow-lg' : 'text-gray-400 hover:text-gray-200'}`}
            >
              White
            </button>
            <button 
              onClick={() => { setMode('colour'); controlDevice(device.id, 'work_mode', 'colour'); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'colour' ? 'bg-gray-700 text-white shadow-lg' : 'text-gray-400 hover:text-gray-200'}`}
            >
              Color
            </button>
          </div>

          {/* Brightness */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-2 text-gray-300">
                <Sun size={18} />
                <span className="text-sm font-medium">Brightness</span>
              </div>
              <span className="text-sm text-cyan-400 font-mono">{Math.round(brightness / 10)}%</span>
            </div>
            <input 
              type="range" min="10" max="1000" step="10"
              value={brightness}
              onChange={(e) => handleBrightnessChange(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
          </div>

          {/* Color Temp (Only for white mode) */}
          <div className={`space-y-4 transition-opacity duration-300 ${mode === 'white' ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-2 text-gray-300">
                <Thermometer size={18} />
                <span className="text-sm font-medium">Color Temperature</span>
              </div>
            </div>
            <div className="relative h-2 rounded-lg bg-gradient-to-r from-orange-300 via-white to-blue-300">
                <input 
                    type="range" min="0" max="1000" step="10"
                    value={temp}
                    onChange={(e) => handleTempChange(parseInt(e.target.value))}
                    className="absolute inset-0 w-full h-2 bg-transparent appearance-none cursor-pointer accent-gray-500"
                />
            </div>
            <div className="flex justify-between text-xs text-gray-500 font-medium">
                <span>Warm</span>
                <span>Cool</span>
            </div>
          </div>

          {/* Innovative Section */}
          <div className="pt-4 border-t border-gray-800 space-y-4">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center">
              <Settings size={14} className="mr-2" /> Nexus Exclusive Features
            </h3>
            
            <div className="flex items-center justify-between p-3 bg-gray-800/40 rounded-xl border border-gray-700/50">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                      <Thermometer size={18} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-white">Adaptive Circadian Sync</p>
                        <p className="text-xs text-gray-500">Auto-adjust color temp by time of day</p>
                    </div>
                </div>
                <button 
                  onClick={() => {
                      const hour = new Date().getHours();
                      let targetTemp = 500;
                      if (hour >= 6 && hour < 10) targetTemp = 800;
                      else if (hour >= 10 && hour < 16) targetTemp = 1000;
                      else if (hour >= 16 && hour < 20) targetTemp = 400;
                      else targetTemp = 50;
                      handleTempChange(targetTemp);
                  }}
                  className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-xs font-bold rounded-lg border border-blue-500/30 transition-all active:scale-95"
                >
                  Apply Sync
                </button>
            </div>
          </div>

          {/* Color Palette */}
          <div className={`space-y-4 transition-opacity duration-300 ${mode === 'colour' ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-2 text-gray-300">
                <Palette size={18} />
                <span className="text-sm font-medium">Color Presets</span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-3">
              {[
                { name: 'Red', h: 0 }, { name: 'Green', h: 120 }, { name: 'Blue', h: 240 },
                { name: 'Cyan', h: 180 }, { name: 'Purple', h: 300 }, { name: 'Yellow', h: 60 }
              ].map(c => (
                <button 
                  key={c.name}
                  onClick={() => {
                      setModeColor();
                      controlDevice(device.id, 'colour_data_v2', JSON.stringify({ h: c.h, s: 1000, v: 1000 }));
                  }}
                  className="w-full aspect-square rounded-full border-2 border-transparent hover:border-white transition-all shadow-lg"
                  style={{ backgroundColor: `hsl(${c.h}, 80%, 50%)` }}
                />
              ))}
            </div>
          </div>

        </div>

        <div className="p-6 bg-gray-800/50 flex flex-col items-center">
           <button 
             onClick={() => { stopAudio(); onClose(); }}
             className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
           >
             Finish Editing
           </button>
        </div>
      </div>
    </div>
  );
};

export default LightControlModal;
