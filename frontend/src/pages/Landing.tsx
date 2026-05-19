import React from 'react';
import { Link } from 'react-router-dom';
import { useThemeStore } from '../store/themeStore';
import { 
  Zap, 
  ShieldCheck, 
  Clock, 
  Users, 
  Home as HomeIcon,
  Palette,
  BarChart,
  Smartphone,
  Globe,
  Bell
} from 'lucide-react';

export default function Landing() {
  const { isDarkMode, toggleTheme } = useThemeStore();

  const features = [
    { icon: <HomeIcon size={24} />, title: "Unified Dashboard", desc: "Manage all your Tuya devices in one place." },
    { icon: <Clock size={24} />, title: "Activity Timeline", desc: "See exactly who did what and when." },
    { icon: <Users size={24} />, title: "Guest Access", desc: "Create temporary links with expiring access." },
    { icon: <ShieldCheck size={24} />, title: "Granular Permissions", desc: "Control exactly which devices each family member sees." },
    { icon: <Zap size={24} />, title: "Complex Automations", desc: "Set up scheduling and cross-device scenes." },
    { icon: <BarChart size={24} />, title: "Energy Analytics", desc: "Track consumption patterns in beautiful charts." },
    { icon: <Palette size={24} />, title: "Dark/Light Modes", desc: "Easy on the eyes, whenever you need it." },
    { icon: <Globe size={24} />, title: "Local First UI", desc: "Lightning fast interface built with modern tech." },
    { icon: <Smartphone size={24} />, title: "Mobile Responsive", desc: "Optimized for both desktop and mobile viewing." },
    { icon: <Bell size={24} />, title: "Instant Sync", desc: "Real-time state reflections from Tuya cloud." },
  ];

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${isDarkMode ? 'bg-gray-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 py-4 md:px-12 backdrop-blur-md sticky top-0 z-50 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-tr from-cyan-500 to-blue-500 w-8 h-8 rounded-lg flex items-center justify-center shadow-lg shadow-cyan-500/30">
            <Zap size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Project Nexus</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition">
            {isDarkMode ? '☀️' : '🌙'}
          </button>
          <Link to="/login" className="font-medium hover:text-cyan-500 transition border border-transparent hover:border-gray-300 dark:hover:border-gray-700 px-4 py-2 rounded-lg">Log in</Link>
          <Link to="/register" className="bg-cyan-500 hover:bg-cyan-400 text-white px-5 py-2 rounded-lg font-medium shadow-md shadow-cyan-500/20 transition-transform hover:-translate-y-0.5">
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="px-6 py-20 md:px-12 max-w-7xl mx-auto flex flex-col items-center text-center">
        <div className="inline-block mb-4 px-4 py-1.5 rounded-full bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-400 text-sm font-semibold tracking-wide border border-cyan-200 dark:border-cyan-800/50">
          v2.0 Is Now Live
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-tight max-w-4xl">
          The Superior <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Tuya Smart Home</span> Controller
        </h1>
        <p className="text-lg md:text-xl text-gray-600 dark:text-gray-400 mb-10 max-w-2xl leading-relaxed">
          Take absolute control of your smart devices with granular permissions, beautiful insights, and temporary guest access. Upgrade from the default app.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 mb-24">
          <Link to="/register" className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:shadow-cyan-500/40 hover:shadow-xl transition-all hover:-translate-y-1">
            Get Started Free
          </Link>
          <a href="#features" className="px-8 py-4 rounded-xl font-semibold text-lg bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 transition-all">
            Explore Features
          </a>
        </div>

        {/* Features Grid */}
        <div id="features" className="w-full relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-cyan-500/10 dark:bg-cyan-500/5 blur-[120px] -z-10 rounded-full" />
          
          <h2 className="text-3xl md:text-4xl font-bold mb-12">10 Reasons to Switch</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 text-left">
            {features.map((f, i) => (
              <div key={i} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 hover:border-cyan-400 dark:hover:border-cyan-500/50 hover:shadow-lg transition-all group">
                <div className="w-12 h-12 rounded-xl bg-cyan-50 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  {f.icon}
                </div>
                <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-900 mt-20 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">
        <p>© 2026 Project Nexus by Antigravity. Building the ultimate local-first dashboard.</p>
      </footer>
    </div>
  );
}
