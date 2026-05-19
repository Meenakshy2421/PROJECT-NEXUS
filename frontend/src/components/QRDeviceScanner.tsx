import React, { useState, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Upload, Smartphone, CheckCircle2, AlertCircle, Loader2, QrCode, Search, X, ArrowRight, Home } from 'lucide-react';
import api from '../services/api';

interface QRDeviceScannerProps {
  onSuccess?: (device: any) => void;
  onCancel?: () => void;
}

const QRDeviceScanner: React.FC<QRDeviceScannerProps> = ({ onSuccess, onCancel }) => {
  const [scannedId, setScannedId] = useState<string>('');
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Show preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setError(null);
    setDeviceInfo(null);
    setScannedId('');

    // html5-qrcode requires an element ID to exist in the DOM
    const html5QrCode = new Html5Qrcode("qr-reader-hidden");
    
    try {
      setIsScanning(true);
      const result = await html5QrCode.scanFile(file, true);
      
      // Extract Device ID (UUID) from result (might be a URL)
      let deviceId = result;
      try {
        if (result.includes('http')) {
          const urlObj = new URL(result);
          const searchParams = new URLSearchParams(urlObj.search);
          deviceId = searchParams.get('uuid') || searchParams.get('id') || searchParams.get('deviceId') || result;
        }
      } catch (e) {
        // Not a URL, use raw
      }

      setScannedId(deviceId);
      lookupDevice(deviceId);
    } catch (err) {
      console.error('QR Scan Error:', err);
      setError('Could not find a valid QR code in this image. Please try again.');
    } finally {
      setIsScanning(false);
      try { html5QrCode.clear(); } catch(e) {}
    }
  };

  const lookupDevice = async (id: string) => {
    try {
      setIsScanning(true);
      // Leveraging the existing pairing endpoint to get device info
      const response = await api.post('/devices/pairing/qr', { qrCode: id });
      
      if (response.data.success && response.data.device) {
        setDeviceInfo(response.data.device);
      } else {
        setDeviceInfo({ id, name: 'Unknown Tuya Device', category: 'New Hardware' });
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Device lookup failed. Ensure your Tuya account is linked.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleAddDevice = async () => {
    if (!scannedId) return;
    
    try {
      setIsAdding(true);
      // The pairing endpoint also handles registration
      const response = await api.post('/devices/pairing/qr', { qrCode: scannedId });
      
      if (response.data.success) {
        if (onSuccess) onSuccess(response.data.device);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add device.');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-white dark:bg-gray-900 rounded-[2.5rem] overflow-hidden shadow-2xl border dark:border-gray-800">
      {/* Hidden element for html5-qrcode file processing */}
      <div id="qr-reader-hidden" style={{ display: 'none' }}></div>

      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-cyan-500/10 text-cyan-500 rounded-2xl">
              <QrCode size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">QR Scanner</h2>
              <p className="text-sm text-gray-500 font-medium">Upload or enter Device ID</p>
            </div>
          </div>
          {onCancel && (
            <button onClick={onCancel} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-400">
              <X size={20} />
            </button>
          )}
        </div>

        {!scannedId ? (
          <div className="space-y-6">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="group cursor-pointer relative aspect-video rounded-[2rem] border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-cyan-500 dark:hover:border-cyan-500 transition-all flex flex-col items-center justify-center p-8 bg-gray-50/50 dark:bg-gray-800/30 overflow-hidden"
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="absolute inset-0 w-full h-full object-contain p-4 opacity-50 blur-sm" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              )}
              
              <div className="relative flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-white dark:bg-gray-800 rounded-2xl shadow-lg flex items-center justify-center text-cyan-500 mb-4 group-hover:scale-110 transition-transform">
                  {isScanning ? <Loader2 size={32} className="animate-spin" /> : <Upload size={32} />}
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                  {isScanning ? 'Decoding QR...' : 'Upload QR Image'}
                </h3>
                <p className="text-sm text-gray-500">Drag & drop or click to browse (PNG, JPG)</p>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                accept="image/*" 
              />
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-100 dark:border-gray-800"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                <span className="bg-white dark:bg-gray-900 px-4 text-gray-400">Or Manual Entry</span>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text"
                  placeholder="Enter Device ID (UUID)"
                  value={scannedId}
                  onChange={(e) => setScannedId(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-gray-900 dark:text-white font-mono text-sm"
                />
              </div>
              <button 
                onClick={() => scannedId && lookupDevice(scannedId)}
                disabled={!scannedId || isScanning}
                className="px-6 bg-gray-900 dark:bg-white dark:text-gray-900 text-white rounded-2xl font-bold hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
              >
                <Search size={20} />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in zoom-in-95 duration-300">
            <div className="p-6 bg-cyan-500/5 border border-cyan-500/20 rounded-3xl relative overflow-hidden group">
               <div className="absolute -right-4 -top-4 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-colors"></div>
               
               <div className="flex items-start gap-4 mb-6">
                  <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm text-cyan-500">
                    <Smartphone size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        {deviceInfo?.name || 'Device Detected'}
                      </h3>
                      {deviceInfo?.online && (
                        <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 font-mono break-all">{scannedId}</p>
                  </div>
                  <button 
                    onClick={() => { setScannedId(''); setDeviceInfo(null); setError(null); }}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X size={18} />
                  </button>
               </div>

               {deviceInfo && (
                 <div className="grid grid-cols-2 gap-3 mb-2">
                    <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl border dark:border-gray-700">
                       <p className="text-[10px] text-gray-400 uppercase font-black mb-1">Category</p>
                       <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{deviceInfo.category_name || deviceInfo.category || 'Smart Device'}</p>
                    </div>
                    <div className="p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl border dark:border-gray-700">
                       <p className="text-[10px] text-gray-400 uppercase font-black mb-1">Status</p>
                       <p className="text-xs font-bold text-green-500">Available to Link</p>
                    </div>
                 </div>
               )}
            </div>

            <button 
              onClick={handleAddDevice}
              disabled={isAdding}
              className="w-full py-5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black rounded-[1.5rem] shadow-xl shadow-cyan-900/20 flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all"
            >
              {isAdding ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <>
                  <CheckCircle2 size={24} />
                  <span>Confirm and Add Device</span>
                  <ArrowRight size={20} className="ml-2 opacity-50" />
                </>
              )}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3 animate-in slide-in-from-top-2">
            <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
          </div>
        )}
      </div>

      <div className="px-8 py-6 bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-800 flex items-center gap-3">
        <Home size={16} className="text-gray-400" />
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
          Device will be added to your default home
        </p>
      </div>
    </div>
  );
};

export default QRDeviceScanner;
