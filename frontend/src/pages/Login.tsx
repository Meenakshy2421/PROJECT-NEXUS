import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { LogIn, QrCode, X, Upload, Eye, EyeOff, Cpu, ShieldCheck } from 'lucide-react';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { isDarkMode } = useThemeStore();
  const [showScanner, setShowScanner] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    document.body.classList.add('hide-custom-scrollbar');
    return () => document.body.classList.remove('hide-custom-scrollbar');
  }, []);

  useEffect(() => {
    if (showScanner) {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );
      
      scanner.render(
        (decodedText) => {
          if (decodedText.includes('/guest-access?token=')) {
            scanner.clear();
            setShowScanner(false);
            window.location.href = decodedText;
          } else {
            alert('Invalid QR code format for Nexus Guest Pass.');
          }
        },
        (error) => {}
      );
      
      scannerRef.current = scanner;

      return () => {
        scanner.clear().catch(e => console.error(e));
      };
    }
  }, [showScanner]);

  const handleFileScan = async (file: File) => {
    try {
      const html5QrCode = new Html5Qrcode("qr-reader-hidden");
      const decodedText = await html5QrCode.scanFile(file, true);
      if (decodedText && decodedText.includes('/guest-access?token=')) {
        if (scannerRef.current) {
          await scannerRef.current.clear();
        }
        setShowScanner(false);
        window.location.href = decodedText;
      } else {
        alert('Invalid QR code format for Nexus Guest Pass.');
      }
    } catch (err) {
      alert('Could not find a valid QR code in this image.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileScan(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.user, data.token);
      
      // Role-Based Redirection (RBAC)
      if (data.user.role === 'SUPER_ADMIN') {
        navigate('/super-admin');
      } else {
        navigate('/dashboard');
      }
    } catch (e: any) {
      alert(e.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div className={`min-h-screen relative overflow-hidden flex items-center justify-center p-4 transition-colors duration-500 bg-[#060813]`}>
      
      {/* Self-contained premium styles for animation keyframes */}
      <style>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) scale(1) rotate(0deg); }
          50% { transform: translateY(-30px) scale(1.08) rotate(10deg); }
        }
        @keyframes float-reverse {
          0%, 100% { transform: translateY(0px) scale(1) rotate(0deg); }
          50% { transform: translateY(30px) scale(0.92) rotate(-10deg); }
        }
        .animate-float-1 {
          animation: float-slow 15s ease-in-out infinite;
        }
        .animate-float-2 {
          animation: float-reverse 18s ease-in-out infinite;
        }
        .custom-glass {
          background: rgba(8, 10, 24, 0.65);
          backdrop-filter: blur(40px);
          -webkit-backdrop-filter: blur(40px);
        }
      `}</style>

      {/* Floating Animated Mesh Gradients (Ambient Orbs) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Neon Turquoise Orb */}
        <div className="absolute -top-48 -left-48 w-[45rem] h-[45rem] rounded-full bg-gradient-to-tr from-cyan-500/25 to-blue-600/20 blur-[120px] animate-float-1" />
        
        {/* Neon Purple/Magenta Orb */}
        <div className="absolute -bottom-48 -right-48 w-[40rem] h-[40rem] rounded-full bg-gradient-to-br from-purple-600/20 to-pink-500/15 blur-[130px] animate-float-2" />
        
        {/* Subtle center background mesh */}
        <div className="absolute top-1/4 left-1/3 w-[30rem] h-[30rem] rounded-full bg-gradient-to-tr from-indigo-500/10 to-teal-500/10 blur-[100px] animate-pulse duration-[10000ms]" />
      </div>

      {/* Futuristic Background grid decoration */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:4rem_4rem] z-0 pointer-events-none" />

      {/* Login Card Container */}
      <form 
        onSubmit={handleLogin} 
        className="w-full max-w-md border border-white/[0.08] p-8 md:p-10 rounded-[2.5rem] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] relative z-10 custom-glass overflow-hidden"
      >
        {/* Top glowing edge highlight decoration */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/40 to-purple-500/40" />

        {/* Top Header Section */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4">
            {/* Pulsing hex/cyber highlight behind the icon */}
            <div className="absolute -inset-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-2xl blur-lg opacity-40 animate-pulse" />
            <div className="relative bg-gradient-to-tr from-cyan-500 to-blue-500 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <Cpu className="text-white" size={28} />
            </div>
          </div>
          <h1 className="text-4xl font-black tracking-tighter bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            NEXUS
          </h1>
          <span className="text-[9px] font-black uppercase tracking-[0.25em] text-cyan-400/90 mt-1 flex items-center gap-1.5">
            <ShieldCheck size={10} className="text-cyan-400" /> SYSTEM ACCESS AUTHORIZED
          </span>
        </div>

        {/* Inputs */}
        <div className="space-y-4.5 mb-6">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Terminal Login ID</label>
            <input 
              type="email" 
              placeholder="name@domain.com" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl border border-white/5 bg-white/[0.03] text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 focus:bg-white/[0.06] transition-all duration-300 placeholder:text-slate-600 text-sm font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Access Cipher Key</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••••••" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 pr-12 rounded-xl border border-white/5 bg-white/[0.03] text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 focus:bg-white/[0.06] transition-all duration-300 placeholder:text-slate-600 text-sm"
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-400 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
        </div>

        {/* Form Controls */}
        <div className="flex items-center justify-between mb-8 text-xs">
          <label className="flex items-center text-slate-400 cursor-pointer hover:text-white transition-colors">
            <input 
              type="checkbox" 
              className="mr-2.5 rounded border-white/10 bg-white/[0.03] text-cyan-500 focus:ring-0 focus:ring-offset-0" 
            />
            Keep Authenticated
          </label>
          <Link 
            to="/forgot-password" 
            className="text-cyan-400 font-black tracking-wider uppercase text-[10px] hover:text-cyan-300 transition-colors"
          >
            Forgot Password?
          </Link>
        </div>

        {/* Action Button */}
        <button 
          type="submit" 
          className="w-full py-4 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm uppercase tracking-widest rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.55)] transition-all duration-300 hover:-translate-y-0.5"
        >
          Sign In
        </button>
        
        {/* Guest access / alternative methods */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/5"></div>
            </div>
            <div className="relative bg-[#0b0e1b] px-4 text-[9px] font-black uppercase tracking-widest text-slate-500">
              Secondary Authorization
            </div>
          </div>
          
          {!showScanner ? (
            <button 
              type="button"
              onClick={() => setShowScanner(true)}
              className="w-full py-3.5 border border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 text-purple-400 hover:text-purple-300 font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
            >
              <QrCode size={16} /> Scan Guest Pass
            </button>
          ) : (
            <div 
              className="border border-purple-500/30 rounded-2xl overflow-hidden bg-purple-950/10 p-4 relative transition-all"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
            >
              <button 
                type="button" 
                onClick={() => setShowScanner(false)}
                className="absolute top-4 right-4 z-10 p-1.5 bg-red-500/20 hover:bg-red-500 text-white rounded-lg transition-all shadow-lg border border-red-500/30"
              >
                <X size={14} />
              </button>
              <div id="qr-reader" className="w-full rounded-xl overflow-hidden border border-white/5"></div>
              <div id="qr-reader-hidden" style={{ display: 'none' }}></div>
              <div className="text-center mt-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-purple-400 flex items-center justify-center gap-1.5">
                   <Upload size={14}/> Drag & Drop Pass Image
                </p>
                <p className="text-[9px] text-slate-500 mt-1">Or hold pass to system scanner</p>
              </div>
            </div>
          )}
        </div>

        <p className="mt-8 text-center text-slate-500 text-xs">
          Need terminal access? <Link to="/register" className="text-cyan-400 hover:text-cyan-300 hover:underline font-semibold ml-1">Request Account</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
