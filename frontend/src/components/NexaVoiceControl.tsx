import React, { useState, useEffect, useRef } from 'react';
import { useDeviceStore } from '../store/deviceStore';
import { useRoomStore } from '../store/roomStore';
import api from '../services/api';
import { Mic, MicOff, HelpCircle, X, Volume2, Play } from 'lucide-react';

interface NexaVoiceControlProps {}

// Setup recognition compatibility
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export const NexaVoiceControl: React.FC<NexaVoiceControlProps> = () => {
  const { devices, controlDevice, fetchDevices } = useDeviceStore();
  const { rooms } = useRoomStore();

  const [isActive, setIsActive] = useState(false);
  
  const [status, setStatusState] = useState<'idle' | 'waiting' | 'listening'>('idle');
  const statusRef = useRef<'idle' | 'waiting' | 'listening'>('idle');
  const setStatus = (val: 'idle' | 'waiting' | 'listening') => {
    statusRef.current = val;
    setStatusState(val);
  };

  const devicesRef = useRef(devices);
  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  const roomsRef = useRef(rooms);
  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  const silenceTimeoutRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);

  const [transcript, setTranscript] = useState('');
  const [responseLog, setResponseLog] = useState<string[]>([]);
  const [showHelp, setShowHelp] = useState(false);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);

  // Load voices for synthesis
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    const updateVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      // Try to find a male/masculine sounding English voice
      const maleVoice = allVoices.find(v => {
        const name = v.name.toLowerCase();
        return (
          v.lang.startsWith('en') &&
          (name.includes('male') ||
            name.includes('david') ||
            name.includes('guy') ||
            name.includes('google us') ||
            (name.includes('microsoft') && !name.includes('zira') && !name.includes('hazel')))
        );
      }) || allVoices.find(v => v.lang.startsWith('en')); // Fallback to any English voice

      setSelectedVoice(maleVoice || null);
    };

    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    
    // Flag speaking state to ignore mic feedback
    isSpeakingRef.current = true;
    
    // Stop recognition temporary during speak so they don't contend
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    
    window.speechSynthesis.cancel(); // Stop any current speaking
    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.pitch = 0.85; // Deep male voice pitch adjustment
    utterance.rate = 1.0;
    
    utterance.onstart = () => {
      isSpeakingRef.current = true;
    };

    const resumeListening = () => {
      isSpeakingRef.current = false;
      if (isListeningRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          // Speech recognition already started/active, ignore error safely
        }
      }
    };

    utterance.onend = resumeListening;
    utterance.onerror = resumeListening;
    
    window.speechSynthesis.speak(utterance);
    setResponseLog(prev => [text, ...prev].slice(0, 5));
  };

  // Start the voice system
  const startSystem = () => {
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported by this browser. Please use Chrome or Edge.');
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onstart = () => {
      isListeningRef.current = true;
      // Only set status to waiting if it is currently idle (e.g. initial start).
      // This prevents restarts of the continuous speech recognition from wiping out active 'listening' states.
      setStatus(current => current === 'idle' ? 'waiting' : current);
    };

    rec.onresult = (event: any) => {
      // Ignore microphone feedback completely if Nexa is currently speaking
      if (isSpeakingRef.current) {
        return;
      }

      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcriptSegment = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptSegment;
        } else {
          interimTranscript += transcriptSegment;
        }
      }

      // Prioritize final results, fallback to interim for instant wake word responsiveness
      const activeText = finalTranscript || interimTranscript;
      if (activeText.trim()) {
        setTranscript(activeText);
        processVoiceCommand(activeText);
      }
    };

    rec.onerror = (e: any) => {
      console.error('Speech recognition error:', e);
      if (e.error === 'not-allowed') {
        setTranscript('⚠️ Microphone access denied! Please enable microphone permissions in your browser address bar.');
        speak("Please allow microphone access in your browser settings to use Nexa.");
        stopSystem();
      } else if (e.error === 'no-speech') {
        // Quietly reset transcript without fully shutting down
        setTranscript('🎤 Listening... (Speak a command)');
      } else if (e.error === 'network') {
        setTranscript('⚠️ Connection error. Nexa needs internet to parse speech.');
        speak("A network error occurred. Please check your internet connection.");
      }
    };

    rec.onend = () => {
      // Auto-restart if system is meant to be active and Nexa is not speaking
      if (isListeningRef.current && !isSpeakingRef.current) {
        try {
          recognitionRef.current.start();
        } catch (err) {
          console.error(err);
        }
      }
    };

    recognitionRef.current = rec;
    setIsActive(true);
    try {
      rec.start();
    } catch (e) {
      console.error(e);
    }

    // Greet the user premiumly
    speak("Nexa voice control activated. Say Nexa followed by your command.");
  };

  const stopSystem = () => {
    isListeningRef.current = false;
    setIsActive(false);
    setStatus('idle');
    isSpeakingRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    window.speechSynthesis.cancel();
  };

  const toggleVoiceSystem = () => {
    if (isActive) {
      stopSystem();
    } else {
      startSystem();
    }
  };

  // Wake word & command coordinator
  const processVoiceCommand = (rawText: string) => {
    const lowerText = rawText.toLowerCase().trim();
    const currentStatus = statusRef.current;
    
    // Check if we are currently listening for the general command (already waked up) or waiting for wake word
    if (currentStatus === 'waiting') {
      const nexaIndex = lowerText.indexOf('nexa');
      if (nexaIndex === -1) {
        // Silently ignore or say wake warning if they tried talking directly without wake word
        speak("I didn't catch that. Try saying Nexa followed by your command.");
        return;
      }

      // Remove "nexa" and any leading filler words to get the actual command
      const commandText = lowerText.substring(nexaIndex + 4).trim();
      
      if (!commandText) {
        setStatus('listening'); // Enter listening state to capture subsequent voice input
        speak("Yes? What can I do for you?");
        
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        // Temporarily reset status back to waiting after some time
        silenceTimeoutRef.current = setTimeout(() => {
          if (statusRef.current === 'listening') {
            setStatus('waiting');
          }
        }, 6000);
        return;
      }
      
      // We got a complete command e.g. "Nexa turn on lamp"
      parseAndExecute(commandText);
    } else if (currentStatus === 'listening') {
      if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
      // Already waked up, directly parse this command
      parseAndExecute(lowerText);
      setStatus('waiting'); // Return to waiting for wake word
    }
  };

  // Helper function to extract device state value
  const getDeviceValue = (device: any, code: string) => {
    try {
      const rawState = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState;
      if (Array.isArray(rawState)) {
        return rawState.find(s => s.code === code)?.value;
      } else if (rawState && typeof rawState === 'object') {
        return rawState[code];
      }
    } catch(e) {}
    return undefined;
  };

  // Intent parsing & action execution
  const parseAndExecute = async (command: string) => {
    console.log('[Nexa Voice Parser] Command:', command);
    const currentDevices = devicesRef.current;
    const currentRooms = roomsRef.current;

    // 1. HELP command
    if (command === 'help' || command.includes('help me') || command.includes('what can you do')) {
      speak("You can say Turn on or off a device, set brightness to a percentage, change colors to blue or red, activate a scene, or ask what's the temperature. Just remember to say Nexa first.");
      return;
    }

    // 2. TURN OFF ALL LIGHTS
    if (command.includes('turn off all lights') || command.includes('switch off all lights') || command.includes('turn off all the lights')) {
      const lights = currentDevices.filter(d => ['light', 'dj'].includes(d.type || ''));
      if (lights.length === 0) {
        speak("I couldn't find any lights in your home.");
        return;
      }
      speak("Turning off all lights.");
      for (const light of lights) {
        controlDevice(light.id, 'switch_led', false);
      }
      return;
    }

    // 3. TURN ON ALL LIGHTS
    if (command.includes('turn on all lights') || command.includes('switch on all lights') || command.includes('turn on all the lights')) {
      const lights = currentDevices.filter(d => ['light', 'dj'].includes(d.type || ''));
      if (lights.length === 0) {
        speak("I couldn't find any lights in your home.");
        return;
      }
      speak("Turning on all lights.");
      for (const light of lights) {
        controlDevice(light.id, 'switch_led', true);
      }
      return;
    }

    // 4. ACTIVATE SCENES
    const sceneRegex = /(?:activate|trigger|turn on|start)\s+([a-zA-Z0-9\s]+?)(?:\s+mode|\s+scene)?$/i;
    const sceneMatch = command.match(sceneRegex);
    if (sceneMatch) {
      const potentialSceneName = sceneMatch[1].trim();
      try {
        const { data } = await api.get('/scenes');
        const scenes = data.scenes || [];
        const matchedScene = scenes.find((s: any) => s.name.toLowerCase().includes(potentialSceneName));
        if (matchedScene) {
          await api.post(`/scenes/${matchedScene.id}/activate`);
          speak(`Activating ${matchedScene.name} mode.`);
          return;
        }
      } catch(e) {
        console.error('Scene voice activation failed:', e);
      }
    }

    // 5. TEMPERATURE / SENSOR QUERY
    if (command.includes('temperature') || command.includes('how hot') || command.includes('how cold') || command.includes('temp')) {
      // Find room if mentioned
      const mentionedRoom = currentRooms.find(r => command.includes(r.name.toLowerCase()));
      const sensorDevices = currentDevices.filter(d => ['sensor', 'temp_humid', 'wsdcg'].includes(d.type || ''));

      const targets = mentionedRoom 
        ? sensorDevices.filter(d => d.roomId === mentionedRoom.id)
        : sensorDevices;

      if (targets.length === 0) {
        speak(mentionedRoom 
          ? `I couldn't find any temperature sensors in the ${mentionedRoom.name}.`
          : "I couldn't find any temperature sensors in your home."
        );
        return;
      }

      // Extract temperature
      let sum = 0;
      let count = 0;
      targets.forEach(d => {
        const rawTemp = getDeviceValue(d, 'va_temperature') ?? getDeviceValue(d, 'temperature_current') ?? getDeviceValue(d, 'temperature');
        const temp = Number(rawTemp);
        if (!isNaN(temp)) {
          sum += temp;
          count++;
        }
      });

      if (count === 0) {
        speak("The sensors are not reporting temperature right now.");
        return;
      }

      const avgTemp = (sum / count).toFixed(1);
      speak(mentionedRoom 
        ? `The temperature in the ${mentionedRoom.name} is ${avgTemp} degrees Celsius.`
        : `The average temperature in your home is ${avgTemp} degrees Celsius.`
      );
      return;
    }

    // 6. DEVICE CONTROL INTENTS (Power, Brightness, Color)
    // Find target device by scoring names & rooms
    let bestDevice: any = null;
    let highestScore = 0;

    currentDevices.forEach(d => {
      let score = 0;
      const deviceName = d.name.toLowerCase();
      
      // Exact or partial name matches
      if (command.includes(deviceName)) score += 10;
      
      // Match parts of device name
      const nameParts = deviceName.split(' ');
      nameParts.forEach(part => {
        if (part.length > 2 && command.includes(part)) score += 3;
      });

      // Match room name if device is in that room
      if (d.roomId) {
        const room = currentRooms.find(r => r.id === d.roomId);
        if (room && command.includes(room.name.toLowerCase())) {
          score += 5;
        }
      }

      // Prefer online devices
      if (d.isOnline) score += 1;

      if (score > highestScore) {
        highestScore = score;
        bestDevice = d;
      }
    });

    if (!bestDevice || highestScore < 3) {
      speak("Sorry, I couldn't find a device called that in your home.");
      return;
    }

    const isLight = ['light', 'dj'].includes(bestDevice.type || '');
    const powerCommand = isLight ? 'switch_led' : 'switch';

    // A. POWER INTENT
    if (command.startsWith('turn on') || command.startsWith('switch on') || command.includes('enable') || command.endsWith('on')) {
      controlDevice(bestDevice.id, powerCommand, true);
      speak(`Turning on ${bestDevice.name}.`);
      return;
    }
    if (command.startsWith('turn off') || command.startsWith('switch off') || command.includes('disable') || command.endsWith('off')) {
      controlDevice(bestDevice.id, powerCommand, false);
      speak(`Turning off ${bestDevice.name}.`);
      return;
    }

    // B. BRIGHTNESS INTENT
    const brightnessRegex = /(\d+)\s*%/;
    const brightnessMatch = command.match(brightnessRegex);
    if (brightnessMatch && isLight) {
      const percentage = Math.min(100, Math.max(1, parseInt(brightnessMatch[1])));
      const value = Math.round((percentage / 100) * 1000);
      controlDevice(bestDevice.id, 'bright_value_v2', value);
      speak(`Setting ${bestDevice.name} to ${percentage} percent.`);
      return;
    }

    // C. COLOR / TEMP INTENT
    if (isLight) {
      if (command.includes('warm white') || command.includes('warm')) {
        controlDevice(bestDevice.id, 'work_mode', 'white');
        controlDevice(bestDevice.id, 'temp_value_v2', 200);
        speak(`Setting ${bestDevice.name} to warm white.`);
        return;
      }
      if (command.includes('cool white') || command.includes('cool')) {
        controlDevice(bestDevice.id, 'work_mode', 'white');
        controlDevice(bestDevice.id, 'temp_value_v2', 800);
        speak(`Setting ${bestDevice.name} to cool white.`);
        return;
      }

      // Common Color presets
      const colors: Record<string, number> = {
        red: 0,
        orange: 30,
        yellow: 60,
        green: 120,
        cyan: 180,
        blue: 240,
        purple: 300,
        pink: 330
      };

      for (const [colorName, hue] of Object.entries(colors)) {
        if (command.includes(colorName)) {
          controlDevice(bestDevice.id, 'work_mode', 'colour');
          controlDevice(bestDevice.id, 'colour_data_v2', JSON.stringify({ h: hue, s: 1000, v: 1000 }));
          speak(`Setting ${bestDevice.name} to ${colorName}.`);
          return;
        }
      }
    }

    // fallback when command was not understood
    speak("Sorry, I didn't understand that command. Try saying 'Nexa help' for options.");
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      
      {/* Dynamic Status / Feedback Overlay */}
      {isActive && (
        <div className="mb-4 mr-1 bg-gray-950/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-2xl w-72 max-w-sm animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex justify-between items-center mb-3">
            <span className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${status === 'listening' ? 'bg-green-500 animate-pulse' : 'bg-red-500 animate-pulse'}`} />
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                {status === 'listening' ? '🟢 READY LISTEN' : '🔴 WAIT FOR "NEXA"'}
              </span>
            </span>
            <button onClick={() => setShowHelp(h => !h)} className="p-1 hover:bg-white/5 rounded-md text-gray-500 hover:text-white transition-colors">
              <HelpCircle size={14} />
            </button>
          </div>

          <p className="text-xs text-gray-500 font-bold mb-2">
            {status === 'listening' ? 'Listening for command...' : "Say 'Nexa' first..."}
          </p>

          {transcript && (
            <div className="bg-white/5 border border-white/5 rounded-xl p-2.5 mb-2 font-mono text-[11px] text-cyan-400 max-h-12 overflow-y-auto no-scrollbar">
              "{transcript}"
            </div>
          )}

          {/* Help panel */}
          {showHelp && (
            <div className="border-t border-white/5 pt-3.5 mt-3 space-y-2 text-[10px] text-gray-400">
              <p className="font-bold text-white uppercase tracking-wider text-[9px] mb-1.5">Voice Commands:</p>
              <div className="grid grid-cols-1 gap-1 font-mono">
                <div>• "Nexa, turn on Bedroom Lamp"</div>
                <div>• "Nexa, set light to warm white"</div>
                <div>• "Nexa, set light to blue"</div>
                <div>• "Nexa, set brightness to 50%"</div>
                <div>• "Nexa, turn off all lights"</div>
                <div>• "Nexa, what's the temperature?"</div>
                <div>• "Nexa, activate Movie Mode"</div>
              </div>
            </div>
          )}

          {/* Response log */}
          {responseLog.length > 0 && !showHelp && (
            <div className="flex items-center gap-2 text-[10px] text-gray-500 border-t border-white/5 pt-2 mt-2">
              <Volume2 size={12} className="text-cyan-500 shrink-0" />
              <span className="truncate italic">Nexa: "{responseLog[0]}"</span>
            </div>
          )}
        </div>
      )}

      {/* Futuristic Float Trigger Button */}
      <button
        onClick={toggleVoiceSystem}
        className={`w-14 h-14 rounded-full flex flex-col items-center justify-center transition-all duration-500 border relative ${
          isActive 
            ? 'bg-cyan-500 border-cyan-400 text-white shadow-[0_0_25px_rgba(6,182,212,0.5)] scale-110' 
            : 'bg-gray-900 hover:bg-gray-850 border-white/10 text-gray-400 hover:text-white hover:border-white/20 shadow-2xl'
        }`}
      >
        {isActive ? (
          <span className="relative flex h-5 w-5 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <Mic size={20} />
          </span>
        ) : (
          <Mic size={20} />
        )}
        <span className="text-[8px] font-black uppercase tracking-widest mt-1">NEXA</span>

        {/* Ambient Pulsing ring when waiting */}
        {isActive && status === 'waiting' && (
          <div className="absolute inset-0 rounded-full border border-red-500/30 animate-ping duration-1000" />
        )}
        {/* Ambient Pulsing ring when command mode is live */}
        {isActive && status === 'listening' && (
          <div className="absolute inset-0 rounded-full border border-green-500/50 animate-ping duration-750" />
        )}
      </button>
    </div>
  );
};
