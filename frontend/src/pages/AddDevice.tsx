import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wifi, Search, Smartphone, ShieldCheck, Loader2, CheckCircle2, ChevronLeft, Router as RouterIcon, X, QrCode, Camera, Lightbulb, Activity, RefreshCcw, Upload } from 'lucide-react';

import api from '../services/api';
import QRDeviceScanner from '../components/QRDeviceScanner';

type ScanStatus = 'idle' | 'scanning' | 'found' | 'configuring' | 'connecting' | 'pairing' | 'qr-scan' | 'qr-upload' | 'ap-mode' | 'radar' | 'success' | 'error';

interface MockDevice {
  id: string;
  tuyaDeviceId?: string;
  name: string;
  type: string;
  icon: any;
  mac: string;
  source?: 'local' | 'cloud' | 'bluetooth';
  isNew?: boolean;
  model?: string;
}

const AddDevice: React.FC = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [foundDevices, setFoundDevices] = useState<MockDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<MockDevice | null>(null);
  
  const [wifiSsid, setWifiSsid] = useState('MyHomeNetwork_5G');
  const [wifiPassword, setWifiPassword] = useState('');
  const [progress, setProgress] = useState(0);
  const [pairingToken, setPairingToken] = useState<string | null>(null);
  const [qrResult, setQrResult] = useState<string | null>(null);
  const [bluetoothSupported, setBluetoothSupported] = useState<boolean>(true);
  const [scanStatus, setScanStatus] = useState<string>('Ready to scan');
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    // Check if Bluetooth is supported
    if (!navigator.bluetooth) {
      setBluetoothSupported(false);
    }
  }, []);

  const startDiscovery = async () => {
    // 1. Bluetooth Scan (Must be FIRST to catch user gesture)
    if (navigator.bluetooth) {
      try {
        console.log('[DISCOVERY] Triggering Bluetooth Picker...');
        const device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: [0xfd50, 0xfe95, 'generic_access', 'device_information']
        });

        if (device) {
          console.log('[DISCOVERY] Device selected:', device.name);
          const bleDevice: MockDevice = {
            id: device.id,
            name: device.name || 'Smart Device',
            type: 'sensor',
            icon: Activity,
            mac: device.id,
            source: 'bluetooth',
            isNew: true,
            model: 'Bluetooth Discoverable'
          };
          setFoundDevices(prev => [...prev, bleDevice]);
          setStatus('found');
          return; // Stop here if we found it via BLE
        }
      } catch (e) {
        console.warn('Bluetooth scan skipped or failed:', e);
      }
    }

    // 2. Fallback/Concurrent: Start Radar & Network Scan
    setStatus('radar');
    setFoundDevices([]);
    
    try {
      const res = await api.get('/devices/scan');
      if (res.data.success && res.data.devices) {
        const mappedDevices = res.data.devices.map((d: any) => ({
          id: d.id || d.mac,
          tuyaDeviceId: d.tuyaDeviceId,
          name: d.name,
          type: d.type,
          source: d.source || 'local',
          isNew: d.isNew,
          model: d.model,
          icon: d.type === 'light' ? Lightbulb : d.type === 'sensor' ? Activity : Smartphone,
          mac: d.mac || d.ip
        }));
        
        setFoundDevices(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const newOnes = mappedDevices.filter((m: any) => !existingIds.has(m.id));
          return [...prev, ...newOnes];
        });
      }
    } catch (e) {
      console.warn('Network scan failed', e);
    }
  };

  const handleConnect = () => {
    setStatus('connecting');
    setProgress(0);
    
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += Math.random() * 20;
      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(interval);
        addDeviceToBackend();
      }
      setProgress(Math.floor(currentProgress));
    }, 300);
  };

  const handleStartPairing = async () => {
    try {
      setStatus('connecting');
      setProgress(10);
      const res = await api.post('/devices/pairing/start', {
        ssid: wifiSsid,
        password: wifiPassword
      });

      if (res.data.success) {
        setPairingToken(res.data.token);
        setStatus('pairing');
        startPairingPoll(res.data.token);
      } else {
        setStatus('error');
      }
    } catch (e) {
      setStatus('error');
    }
  };

  const startPairingPoll = (token: string) => {
    let attempts = 0;
    const maxAttempts = 45; // 90 seconds
    const interval = setInterval(async () => {
      attempts++;
      // Progress represents time elapsed, not "fake" completion
      setProgress(Math.floor((attempts / maxAttempts) * 100));
      
      try {
        const res = await api.get(`/devices/pairing/status/${token}`);
        if (res.data.success && res.data.completed) {
          clearInterval(interval);
          setProgress(100);
          setStatus('success');
        }
      } catch (e) {
        console.warn('Poll failed', e);
      }

      if (attempts >= maxAttempts) {
        clearInterval(interval);
        setStatus('error');
      }
    }, 2000);
  };


  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const linkingRef = useRef(false);

  useEffect(() => {
    if (status !== 'qr-scan') return;

    setCameraError(null);
    setScanStatus('Starting camera...');
    linkingRef.current = false;
    let frameCount = 0;

    const startCamera = async () => {
      try {
        // Dynamic import
        const jsQRModule = await import('jsqr');
        const jsQR = (jsQRModule as any).default ?? jsQRModule;
        
        // Verify jsQR loaded
        if (typeof jsQR !== 'function') {
          setCameraError(`jsQR is not a function, got: ${typeof jsQR}`);
          return;
        }
        setScanStatus('jsQR loaded. Requesting camera...');

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setScanStatus('Camera active. Scanning...');

        const scan = () => {
          if (!videoRef.current || !canvasRef.current) {
            rafRef.current = requestAnimationFrame(scan);
            return;
          }
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height);
              frameCount++;
              if (frameCount % 30 === 0) {
                setScanStatus(`Scanning... (${frameCount} frames processed)`);
              }
              if (code && !linkingRef.current) {
                linkingRef.current = true;
                const rawData = code.data;
                console.log('[QR RAW DATA]', rawData);
                
                // Smart UUID extraction for various Tuya QR formats
                let uuid = rawData;
                try {
                  if (rawData.includes('http')) {
                    const url = new URL(rawData);
                    // Check query params: ?uuid=, ?id=, ?p=, ?deviceId=
                    uuid = url.searchParams.get('uuid') 
                        || url.searchParams.get('id')
                        || url.searchParams.get('deviceId')
                        || url.searchParams.get('token')
                        || '';
                    
                    // If p= param exists, try to decode it (Tuya base64 encoded)
                    const pParam = url.searchParams.get('p');
                    if (pParam) {
                      try {
                        const decoded = atob(pParam);
                        const parsed = JSON.parse(decoded);
                        uuid = parsed.uuid || parsed.id || parsed.deviceId || pParam;
                      } catch {
                        uuid = pParam; // Use raw p value
                      }
                    }
                    
                    // Check path segments: /s/p/UUID or /smartlife/UUID
                    if (!uuid) {
                      const pathParts = url.pathname.split('/').filter(Boolean);
                      // Last path segment might be UUID
                      const lastPart = pathParts[pathParts.length - 1];
                      if (lastPart && lastPart.length > 10 && lastPart !== 'smartlife' && lastPart !== 's' && lastPart !== 'p') {
                        uuid = lastPart;
                      }
                    }
                    
                    // If still no UUID found, send the full URL to backend for parsing
                    if (!uuid) {
                      uuid = rawData;
                    }
                  }
                } catch (e) {
                  uuid = rawData; // Not a URL, use raw QR data
                }
                
                console.log('[QR EXTRACTED UUID]', uuid);
                setScanStatus(`Detected: ${rawData}`);
                setQrResult(uuid);
                api.post('/devices/pairing/qr', { qrCode: uuid })
                  .then(res => { if (res.data.success) setStatus('success'); })
                  .catch(() => { linkingRef.current = false; });
              }
            }
          }
          rafRef.current = requestAnimationFrame(scan);
        };
        rafRef.current = requestAnimationFrame(scan);
      } catch (err: any) {
        setCameraError(err.message || err.toString());
      }
    };

    startCamera();

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [status]);

  const handleQRScan = () => {
    setStatus('qr-scan');
  };

  const handleAPMode = () => {
    setStatus('ap-mode');
  };

  const addDeviceToBackend = async () => {
    if (!selectedDevice) return;
    try {
      await api.post('/devices/add', {
        name: selectedDevice.name,
        type: selectedDevice.type,
        tuyaDeviceId: selectedDevice.tuyaDeviceId
      });
      setStatus('success');
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <header className="p-4 md:px-8 border-b dark:border-gray-800 flex items-center justify-between backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full transition-colors">
            <ChevronLeft size={24} className="text-gray-600 dark:text-gray-300" />
          </button>
          <h1 className="text-2xl font-bold dark:text-white">Add Device</h1>
        </div>
        <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full transition-colors">
            <X size={24} className="text-gray-600 dark:text-gray-300" />
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4">
        {(status === 'idle') && (
          <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-8 duration-700 w-full max-w-2xl px-4">
            <div className="relative mb-12">
               <div className="absolute inset-0 bg-cyan-500 blur-3xl opacity-20 animate-pulse"></div>
               <div className="relative w-32 h-32 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500">
                  <Wifi size={48} className="animate-pulse" />
               </div>
            </div>
            
            <h2 className="text-4xl font-black text-gray-900 dark:text-white mb-4 text-center tracking-tight">
              Add New <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-500">Hardware</span>
            </h2>
            <p className="text-gray-500 text-center max-w-md mb-12 text-lg font-medium">
              Ready to expand your smart home? Select a discovery method below to get started.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              {/* Method 1: Live Scan QR Code */}
              <button 
                onClick={handleQRScan}
                className="flex items-center gap-4 p-6 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl hover:border-cyan-500 hover:bg-cyan-50/30 dark:hover:bg-cyan-900/10 transition-all group shadow-sm"
              >
                <div className="p-3 bg-cyan-500/10 text-cyan-500 rounded-2xl group-hover:bg-cyan-500 group-hover:text-white transition-all">
                  <Camera size={24} />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-gray-900 dark:text-white">Scan QR Code</h3>
                  <p className="text-xs text-gray-500">Use your camera</p>
                </div>
              </button>

              {/* Method 2: Manual Device ID / UID */}
              <button 
                onClick={() => setStatus('qr-scan')} 
                className="flex items-center gap-4 p-6 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 rounded-3xl hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-all group shadow-sm"
              >
                <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl group-hover:bg-blue-500 group-hover:text-white transition-all">
                  <Smartphone size={24} />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-gray-900 dark:text-white">Manual UID</h3>
                  <p className="text-xs text-gray-500">Enter device ID manually</p>
                </div>
              </button>

              {/* Method 3: Upload QR Image */}
              <button 
                onClick={() => setStatus('qr-upload')}
                className="md:col-span-2 flex items-center gap-4 p-6 bg-gradient-to-br from-cyan-600 to-blue-700 text-white rounded-[2rem] hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-cyan-900/20 group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative flex items-center gap-6">
                  <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-md">
                    <Upload size={32} />
                  </div>
                  <div className="text-left">
                    <h3 className="text-xl font-bold">Upload QR Code</h3>
                    <p className="text-sm text-white/70">Select an image from your device</p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {status === 'radar' && (
          <div className="flex flex-col items-center justify-center animate-in zoom-in duration-500 w-full max-w-2xl">
            <div className="relative w-64 h-64 mb-12">
               {/* Radar Circles */}
               <div className="absolute inset-0 border-2 border-cyan-500/20 rounded-full scale-100 animate-ping duration-[3000ms]"></div>
               <div className="absolute inset-0 border-2 border-cyan-500/10 rounded-full scale-150 animate-ping duration-[4000ms]"></div>
               <div className="absolute inset-0 bg-cyan-500/5 rounded-full flex items-center justify-center">
                  <div className="w-4 h-4 bg-cyan-500 rounded-full shadow-[0_0_15px_rgba(6,182,212,0.8)] animate-pulse"></div>
               </div>
               
               {/* Rotating Beam */}
               <div className="absolute inset-0 animate-spin duration-[4000ms] linear">
                  <div className="absolute top-1/2 left-1/2 w-1/2 h-1/2 bg-gradient-to-br from-cyan-500/20 to-transparent origin-top-left rounded-tr-full"></div>
               </div>

               {/* Found Devices Dots */}
               {foundDevices.map((d, i) => (
                 <div 
                  key={d.id}
                  className="absolute w-12 h-12 bg-white dark:bg-gray-800 border-2 border-cyan-500 rounded-2xl flex items-center justify-center shadow-lg animate-in zoom-in slide-in-from-center duration-500"
                  style={{
                    top: `${20 + Math.sin(i * 1.5) * 40}%`,
                    left: `${20 + Math.cos(i * 1.5) * 40}%`
                  }}
                 >
                    <d.icon size={20} className="text-cyan-500" />
                 </div>
               ))}
            </div>

            <div className="text-center space-y-4 max-w-sm">
              <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Searching...</h2>
              <div className="flex flex-col gap-2 items-center">
                <div className="flex items-center gap-3 text-sm font-bold uppercase tracking-widest text-cyan-500">
                  <Loader2 className="animate-spin" size={16} />
                  <span>Scanning multi-channel</span>
                </div>
                <p className="text-gray-500 text-sm font-medium">
                  Looking for nearby devices in pairing mode (Bluetooth or Local Network).
                </p>
              </div>

              {!bluetoothSupported && (
                <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase tracking-wider mb-1">
                    Bluetooth Disabled
                  </p>
                  <p className="text-[11px] text-amber-700/70 dark:text-amber-400/70">
                    Connect via HTTPS to enable browser-level Bluetooth discovery.
                  </p>
                </div>
              )}
              
              {foundDevices.length > 0 ? (
                <button 
                  onClick={() => setStatus('found')}
                  className="mt-8 px-8 py-4 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-2xl font-black shadow-lg shadow-cyan-900/30 hover:scale-105 active:scale-95 transition-all w-full"
                >
                  View {foundDevices.length} Devices Found
                </button>
              ) : (
                <div className="mt-12 animate-in fade-in duration-1000 delay-1000">
                   <div className="p-6 bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-3xl text-left space-y-4 shadow-xl">
                      <div className="flex items-center gap-3 text-cyan-500 font-bold mb-2">
                         <ShieldCheck size={20} />
                         <span className="text-sm">Troubleshooting</span>
                      </div>
                      
                      <div className="space-y-3">
                         <div className="flex gap-3">
                            <div className="w-5 h-5 bg-cyan-500/10 text-cyan-500 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">Is your device <strong>fast-blinking</strong>? If not, reset it by holding the power button for 5-10s.</p>
                         </div>
                         <div className="flex gap-3">
                            <div className="w-5 h-5 bg-cyan-500/10 text-cyan-500 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">Ensure your network is **2.4GHz**. Tuya devices do not support 5GHz.</p>
                         </div>
                         <div className="flex gap-3">
                            <div className="w-5 h-5 bg-cyan-500/10 text-cyan-500 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">Is it a <strong>Zigbee</strong> sensor? You must pair it to a Gateway first.</p>
                         </div>
                      </div>
                      
                      <button 
                        onClick={() => setStatus('configuring')}
                        className="w-full mt-4 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                      >
                        Try Manual EZ Mode Pairing
                      </button>
                   </div>
                </div>
              )}

              <button 
                onClick={() => setStatus('idle')}
                className="block mx-auto text-gray-400 hover:text-red-500 text-sm font-bold transition-all pt-8"
              >
                Cancel Discovery
              </button>
            </div>
          </div>
        )}

        {status === 'found' && (
          <div className="w-full max-w-md animate-in slide-in-from-bottom-8 duration-500">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-green-500">
                <CheckCircle2 size={32} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Devices Found</h2>
              <p className="text-gray-500 mt-2">Select a device to configure and add to your network.</p>
            </div>

            <div className="space-y-4">
              {foundDevices.map(device => (
                <button
                  key={device.id}
                  onClick={() => {
                    setSelectedDevice(device);
                    setStatus('configuring');
                  }}
                  className="w-full bg-white dark:bg-gray-900 border dark:border-gray-800 p-4 rounded-2xl flex items-center gap-4 hover:border-cyan-500 dark:hover:border-cyan-500 transition-all hover:shadow-lg hover:shadow-cyan-500/10 group"
                >
                  <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-xl group-hover:bg-cyan-500/10 group-hover:text-cyan-500 transition-colors text-gray-600 dark:text-gray-300">
                    <device.icon size={24} />
                  </div>
                  <div className="text-left flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-gray-900 dark:text-white text-lg">{device.name}</h3>
                      {device.isNew && (
                        <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-[10px] font-bold uppercase rounded-full border border-green-200 dark:border-green-800 animate-pulse">New Device</span>
                      )}
                      {device.source === 'cloud' ? (
                        <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase rounded-full border border-blue-200 dark:border-blue-800">Cloud</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-[10px] font-bold uppercase rounded-full border border-amber-200 dark:border-amber-800">Local</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 font-mono">{device.model || 'Unknown Model'}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">ID/IP: {device.mac}</p>
                  </div>
                  <ChevronLeft size={20} className="rotate-180 text-gray-400 group-hover:text-cyan-500 transition-colors" />
                </button>
              ))}
            </div>

            <div className="mt-8 pt-8 border-t dark:border-gray-800 flex flex-col items-center">
               <p className="text-sm text-gray-500 mb-4">Don't see your device?</p>
               <button 
                 onClick={() => { setSelectedDevice(null); setStatus('configuring'); }}
                 className="flex items-center gap-2 text-cyan-600 hover:text-cyan-500 font-bold transition-colors"
               >
                 <Wifi size={20} />
                 <span>Manually Add via Wi-Fi (EZ Mode)</span>
               </button>
            </div>
            
            <button 
              onClick={() => { setFoundDevices([]); setStatus('scanning'); }}
              className="mt-4 w-full py-3 text-gray-500 hover:text-gray-400 text-sm transition-colors"
            >
              Scan Again
            </button>
          </div>
        )}

        {status === 'configuring' && (
          <div className="w-full max-w-md animate-in zoom-in-95 duration-300">
            <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 border dark:border-gray-800 shadow-xl">
              <div className="flex items-center justify-center mb-6">
                <div className="p-4 bg-cyan-500/10 rounded-full text-cyan-500">
                  <Wifi size={40} />
                </div>
              </div>
              
              <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">Connect to Wi-Fi</h2>
              <p className="text-center text-gray-500 mb-8">
                {selectedDevice ? `Link ${selectedDevice.name} to your home network.` : 'Pair a new device using EZ Mode (Fast Blinking).'}
              </p>

              {!selectedDevice && (
                <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800/50">
                  <p className="text-xs text-blue-600 dark:text-blue-400 flex items-start gap-3">
                    <Loader2 size={16} className="shrink-0 mt-0.5" />
                    <span>Please ensure your device is <strong>fast blinking</strong> before proceeding. Nexus will broadcast Wi-Fi credentials to nearby hardware.</span>
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Wi-Fi Network (SSID)</label>
                  <input 
                    type="text" 
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                  <input 
                    type="password" 
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Enter network password"
                    className="w-full bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-500">
                <ShieldCheck size={16} className="text-green-500" />
                <span>Credentials are encrypted and sent securely</span>
              </div>

              <button 
                onClick={selectedDevice ? handleConnect : handleStartPairing}
                disabled={!wifiPassword}
                className="w-full mt-6 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-cyan-900/20"
              >
                {selectedDevice ? 'Connect Device' : 'Start Searching'}
              </button>
            </div>
          </div>
        )}

        {status === 'qr-upload' && (
          <div className="w-full max-w-2xl px-4 animate-in fade-in zoom-in duration-300">
             <QRDeviceScanner 
               onSuccess={(device) => {
                 setSelectedDevice(device);
                 setStatus('success');
               }}
               onCancel={() => setStatus('idle')}
             />
          </div>
        )}

        {status === 'qr-scan' && (
          <div className="w-full max-w-md text-center animate-in fade-in duration-300">
             <div className="relative w-full aspect-square mx-auto mb-6 bg-black rounded-3xl overflow-hidden border-4 border-cyan-500 shadow-2xl transition-all">
                {/* Native video element - directly powered by getUserMedia */}
                <video 
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline 
                  muted
                  autoPlay
                />
                {/* Hidden canvas used by jsQR to scan frames */}
                <canvas ref={canvasRef} className="hidden" />
                
                {/* Focus Box Overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-64 h-64 border-2 border-white/30 rounded-2xl relative">
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-cyan-400 -mt-1 -ml-1 rounded-tl-lg"></div>
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-cyan-400 -mt-1 -mr-1 rounded-tr-lg"></div>
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-cyan-400 -mb-1 -ml-1 rounded-bl-lg"></div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-cyan-400 -mb-1 -mr-1 rounded-br-lg"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="text-white/40 text-xs font-medium">Align QR code here</p>
                    </div>
                  </div>
                </div>
             </div>

             {/* Live scan status */}
             <p className="text-xs font-mono text-gray-400 mb-4">{scanStatus}</p>

             {qrResult && (
               <div className="mb-6 p-4 bg-green-500/10 border-2 border-green-500/50 rounded-2xl animate-in zoom-in duration-300">
                 <p className="text-[10px] font-bold text-green-500 uppercase tracking-widest mb-1">Device Detected</p>
                 <p className="font-mono text-xs text-green-600 dark:text-green-400 break-all">{qrResult}</p>
               </div>
             )}

             {cameraError && (
               <div className="mb-6 p-4 bg-red-500/10 border-2 border-red-500/50 rounded-2xl">
                 <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest mb-1">Hardware Error</p>
                 <p className="text-xs text-red-600 dark:text-red-400 font-medium">{cameraError}</p>
               </div>
             )}

             {/* Restart camera button */}
             <button
               onClick={() => { setStatus('idle'); setTimeout(() => setStatus('qr-scanning'), 200); }}
               className="mb-4 px-4 py-2 text-xs font-bold text-gray-500 hover:text-cyan-500 border border-gray-200 dark:border-gray-700 rounded-full transition-all"
             >
               ↺ Restart Camera
             </button>

             
             <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border dark:border-gray-800 shadow-lg mb-6">
                <p className="text-sm font-bold text-gray-900 dark:text-white mb-1">Enter Device ID:</p>
                <p className="text-[11px] text-gray-500 mb-4">Find it in SmartLife App → Device → Settings → Device Info, or at iot.tuya.com</p>
                <div className="flex flex-col gap-3">
                  <input 
                    id="manual-uuid-input"
                    type="text" 
                    placeholder="e.g. bf2a710e5a3dbc8460xyzw"
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border-2 dark:border-gray-700 rounded-xl text-center font-mono focus:border-cyan-500 outline-none text-gray-900 dark:text-white"
                  />
                  <button 
                    onClick={async () => {
                      const input = document.getElementById('manual-uuid-input') as HTMLInputElement;
                      const uuid = input.value;
                      if (!uuid) return;
                      setStatus('connecting');
                      try {
                        const res = await api.post('/devices/pairing/qr', { qrCode: uuid });
                        if (res.data.success) {
                          setStatus('success');
                        } else {
                          setStatus('error');
                        }
                      } catch (e) {
                        setStatus('error');
                      }
                    }}
                    className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-xl transition-all shadow-lg shadow-cyan-900/20"
                  >
                    Link This Device
                  </button>
                </div>
             </div>

             <button 
               onClick={() => setStatus('idle')}
               className="text-gray-500 hover:text-gray-400 font-medium"
             >
               Go Back
             </button>
          </div>
        )}

        {status === 'ap-mode' && (
          <div className="w-full max-w-md">
             <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 border dark:border-gray-800 shadow-xl">
               <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 mb-6 mx-auto">
                  <RouterIcon size={32} />
               </div>
               <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">AP Mode Fallback</h2>
               
               <div className="space-y-6">
                  <div className="flex gap-4">
                     <div className="w-6 h-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">1</div>
                     <p className="text-sm text-gray-600 dark:text-gray-400">Put device in <strong>Slow Blinking</strong> mode (usually by holding reset for 10s).</p>
                  </div>
                  <div className="flex gap-4">
                     <div className="w-6 h-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">2</div>
                     <p className="text-sm text-gray-600 dark:text-gray-400">Connect your computer to the Wi-Fi hotspot named: <br/> <strong className="text-amber-600">SmartLife-XXXX</strong> or <strong className="text-amber-600">SL-XXXX</strong></p>
                  </div>
                  <div className="flex gap-4">
                     <div className="w-6 h-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">3</div>
                     <p className="text-sm text-gray-600 dark:text-gray-400">Return here and click the button below to provision.</p>
                  </div>
               </div>

               <button 
                 onClick={handleStartPairing}
                 className="w-full mt-10 bg-amber-500 hover:bg-amber-400 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-amber-900/20"
               >
                 I'm Connected, Finish Setup
               </button>
               
               <button 
                 onClick={() => setStatus('scanning')}
                 className="w-full mt-4 text-gray-500 hover:text-gray-400 text-sm py-2"
               >
                 Go Back
               </button>
             </div>
          </div>
        )}

        {(status === 'connecting' || status === 'pairing') && (
          <div className="w-full max-w-md text-center animate-in fade-in duration-300">
             <div className="relative w-32 h-32 mx-auto mb-8">
               <svg className="w-full h-full transform -rotate-90">
                 <circle cx="64" cy="64" r="60" className="stroke-gray-200 dark:stroke-gray-800" strokeWidth="8" fill="none" />
                 <circle 
                   cx="64" 
                   cy="64" 
                   r="60" 
                   className="stroke-cyan-500 transition-all duration-300 ease-out" 
                   strokeWidth="8" 
                   fill="none" 
                   strokeDasharray={2 * Math.PI * 60} 
                   strokeDashoffset={2 * Math.PI * 60 * (1 - progress / 100)}
                 />
               </svg>
               <div className="absolute inset-0 flex items-center justify-center flex-col">
                 <span className="text-3xl font-black text-gray-900 dark:text-white">{progress}%</span>
               </div>
             </div>
             
             <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
               {status === 'pairing' ? 'Searching for Device...' : 'Connecting...'}
             </h2>
             <p className="text-gray-500">
               {status === 'pairing' ? 'Waiting for device to register with Tuya Cloud' : `Registering ${selectedDevice?.name} to Nexus Cloud.`}
             </p>
             
             <div className="mt-8 space-y-3 text-sm text-gray-400 text-left max-w-xs mx-auto">
               <div className="flex items-center gap-3">
                 {progress > 20 ? <CheckCircle2 size={16} className="text-green-500" /> : <Loader2 size={16} className="animate-spin text-cyan-500" />}
                 <span className={progress > 20 ? 'text-gray-800 dark:text-gray-200' : ''}>
                   {status === 'pairing' ? 'Generating Pairing Token...' : 'Transmitting credentials...'}
                 </span>
               </div>
               <div className="flex items-center gap-3">
                 {progress > 60 ? <CheckCircle2 size={16} className="text-green-500" /> : (progress > 20 ? <Loader2 size={16} className="animate-spin text-cyan-500" /> : <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-700" />)}
                 <span className={progress > 60 ? 'text-gray-800 dark:text-gray-200' : ''}>
                   {status === 'pairing' ? 'Broadcasting Wi-Fi data...' : 'Connecting to Wi-Fi router...'}
                 </span>
               </div>
               <div className="flex items-center gap-3">
                 {progress >= 100 ? <CheckCircle2 size={16} className="text-green-500" /> : (progress > 60 ? <Loader2 size={16} className="animate-spin text-cyan-500" /> : <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-700" />)}
                 <span className={progress >= 100 ? 'text-gray-800 dark:text-gray-200' : ''}>
                   {status === 'pairing' ? 'Registering with Cloud...' : 'Registering with server...'}
                 </span>
               </div>
             </div>
          </div>
        )}

        {status === 'success' && (
          <div className="w-full max-w-md text-center animate-in zoom-in duration-500">
             <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 size={48} className="text-green-500" />
             </div>
             <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-2">Device Added!</h2>
             <p className="text-gray-500 mb-8">{selectedDevice?.name || 'Your new device'} has been successfully added to your home network.</p>
             
             <button 
               onClick={() => navigate('/dashboard')}
               className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-green-900/20"
             >
               Go to Dashboard
             </button>
          </div>
        )}
        
        {status === 'error' && (
          <div className="w-full max-w-md text-center">
             <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <X size={48} className="text-red-500" />
             </div>
             <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-2">Device Not Found</h2>
             <p className="text-gray-500 mb-8">
               Nexus couldn't find your device. Please ensure:
               <ul className="text-sm text-left list-disc list-inside mt-4 space-y-1 mx-auto max-w-[280px]">
                 <li>Device is in pairing mode (Fast Blinking)</li>
                 <li>Wi-Fi password is correct</li>
                 <li>Computer is on the same 2.4GHz network</li>
               </ul>
             </p>
             
             <button 
               onClick={() => setStatus('configuring')}
               className="w-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold py-4 rounded-xl transition-all"
             >
               Try Again
             </button>
          </div>
        )}
      </main>
    </div>
  );
};

class AddDeviceErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error: error?.message || String(error) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, color: 'red', fontFamily: 'monospace' }}>
          <h2>AddDevice Crashed</h2>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {this.state.error}
          </pre>
          <button onClick={() => this.setState({ hasError: false, error: '' })}>
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const AddDeviceWithBoundary = () => (
  <AddDeviceErrorBoundary>
    <AddDevice />
  </AddDeviceErrorBoundary>
);

export default AddDeviceWithBoundary;
