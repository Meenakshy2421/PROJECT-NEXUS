import React, { useState, useEffect } from 'react';
import { Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useRoomStore } from '../store/roomStore';
import { 
  LogOut, Home as HomeIcon, Settings, ChevronLeft, ChevronRight, 
  Menu, X, LayoutDashboard, Users, History, UserCircle, Plus
} from 'lucide-react';

export const ProtectedRoute: React.FC = () => {
  const { user, token, logout } = useAuthStore();
  const { isDarkMode } = useThemeStore();
  const { rooms, fetchRooms, setActiveRoom } = useRoomStore();
  const location = useLocation();
  const isSuperAdminPage = location.pathname.startsWith('/super-admin');
  
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    fetchRooms();
    
    const handler = () => setIsMobileOpen(true);
    window.addEventListener('toggle-mobile-sidebar', handler);
    return () => window.removeEventListener('toggle-mobile-sidebar', handler);
  }, []);

  const toggleSidebar = () => {
    const newVal = !isCollapsed;
    setIsCollapsed(newVal);
    localStorage.setItem('sidebar_collapsed', newVal.toString());
  };

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  const navItems = [
    { name: 'Home', icon: <HomeIcon size={20} />, path: '/dashboard' },
    ...(user.role === 'SUPER_ADMIN' ? [{ name: 'Super Admin Console', icon: <LayoutDashboard size={20} />, path: '/super-admin' }] : []),
    ...(user.role === 'HOME_ADMIN' ? [{ name: 'Family & Guests', icon: <Users size={20} />, path: '/users' }] : []),
    ...(user.role !== 'GUEST' ? [{ name: 'Timeline', icon: <History size={20} />, path: '/audit' }] : []),
    ...(user.role !== 'GUEST' ? [{ name: 'Settings', icon: <Settings size={20} />, path: '/profile' }] : []),
  ];

  return (
    <div className={`flex min-h-screen overflow-hidden ${isDarkMode ? 'bg-gray-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && !isSuperAdminPage && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      {!isSuperAdminPage && (
        <aside 
          className={`fixed md:relative top-0 left-0 h-screen z-50 transition-all duration-300 ease-in-out border-r
            ${isDarkMode ? 'bg-[#0f172a] border-white/5' : 'bg-white border-gray-200'}
            ${isCollapsed ? 'md:w-[72px]' : 'md:w-[240px]'}
            ${isMobileOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full md:translate-x-0'}
            flex flex-col
          `}
        >
          {/* Header / Logo */}
          <div className="h-20 flex items-center justify-between px-4 border-b border-white/5">
            <Link to="/dashboard" className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
              <div className="bg-gradient-to-tr from-cyan-500 to-blue-500 min-w-[40px] w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/30 shrink-0">
                <span className="text-white font-black text-xl leading-none">N</span>
              </div>
              <h1 className={`font-black text-xl tracking-widest transition-opacity duration-300 ${isCollapsed && !isMobileOpen ? 'opacity-0' : 'opacity-100'}`}>
                NEXUS
              </h1>
            </Link>
            <button className="md:hidden p-2 text-gray-400 hover:text-white" onClick={() => setIsMobileOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items */}
          <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1 no-scrollbar">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => { setActiveRoom(null); setIsMobileOpen(false); }}
                  className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group relative
                    ${isActive ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 hover:bg-white/5 hover:text-white'}
                  `}
                  title={isCollapsed && !isMobileOpen ? item.name : undefined}
                >
                  <div className={`${isActive ? 'text-cyan-400' : 'text-gray-400 group-hover:text-white'} shrink-0`}>
                    {item.icon}
                  </div>
                  <span className={`font-bold text-sm tracking-wide transition-opacity duration-300 whitespace-nowrap ${isCollapsed && !isMobileOpen ? 'opacity-0 w-0 hidden' : 'opacity-100 w-auto'}`}>
                    {item.name}
                  </span>
                  {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-cyan-400 rounded-r-full" />}
                </Link>
              );
            })}

            <div className="my-4 border-t border-white/5" />

            {/* Rooms List */}
            <div className={`px-4 text-xs font-black text-gray-500 uppercase tracking-widest mb-2 transition-opacity duration-300 ${isCollapsed && !isMobileOpen ? 'opacity-0 hidden' : 'opacity-100'}`}>
              Rooms
            </div>
            {rooms.map((room) => {
               // Mock icons based on name
               const lowName = room.name.toLowerCase();
               let roomIcon = "🚪";
               if (lowName.includes('bed')) roomIcon = "🛏️";
               else if (lowName.includes('liv') || lowName.includes('lounge')) roomIcon = "🛋️";
               else if (lowName.includes('kitch')) roomIcon = "🍳";
               else if (lowName.includes('theat') || lowName.includes('cine')) roomIcon = "🎬";
               else if (lowName.includes('bath')) roomIcon = "🚿";

               const isActive = location.pathname === `/room/${room.id}`;
               return (
                <Link
                  key={room.id}
                  to={`/room/${room.id}`}
                  onClick={() => { setIsMobileOpen(false); }}
                  className={`w-full flex items-center gap-4 px-3 py-3 rounded-xl transition-all group relative
                    ${isActive ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400 hover:bg-white/5 hover:text-white'}
                  `}
                  title={isCollapsed && !isMobileOpen ? room.name : undefined}
                >
                  <span className="text-lg shrink-0">{roomIcon}</span>
                  <span className={`font-bold text-sm tracking-wide transition-opacity duration-300 whitespace-nowrap text-left flex-1 ${isCollapsed && !isMobileOpen ? 'opacity-0 w-0 hidden' : 'opacity-100 w-auto'}`}>
                    {room.name}
                  </span>
                  {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-cyan-400 rounded-r-full" />}
                </Link>
               );
            })}
            
            {user.role === 'HOME_ADMIN' && (
               <Link to="/add-device" className={`w-full flex items-center gap-4 px-3 py-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition-all group mt-2`} title={isCollapsed && !isMobileOpen ? "New Room/Device" : undefined}>
                  <Plus size={20} className="shrink-0" />
                  <span className={`font-bold text-sm tracking-wide transition-opacity duration-300 whitespace-nowrap ${isCollapsed && !isMobileOpen ? 'opacity-0 w-0 hidden' : 'opacity-100 w-auto'}`}>
                    New Device
                  </span>
               </Link>
            )}
          </div>

          {/* Footer / User Profile & Toggle */}
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
             <div className={`flex items-center gap-3 overflow-hidden ${isCollapsed && !isMobileOpen ? 'w-10' : 'w-full'}`}>
                <div className="w-10 h-10 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                   <UserCircle size={24} />
                </div>
                <div className={`flex flex-col whitespace-nowrap transition-opacity duration-300 ${isCollapsed && !isMobileOpen ? 'opacity-0 w-0 hidden' : 'opacity-100 w-auto'}`}>
                   <span className="text-sm font-bold text-white truncate max-w-[120px]">{user.name}</span>
                   <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{user.role.replace('_', ' ')}</span>
                </div>
             </div>

             {!isMobileOpen && (
               <button 
                 onClick={toggleSidebar} 
                 className="hidden md:flex p-2 bg-white/5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors shrink-0"
                 title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
               >
                 {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
               </button>
             )}
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header */}
        {!isSuperAdminPage && (
          <header className="md:hidden h-16 flex items-center justify-between px-4 border-b border-white/5 bg-[#0f172a] shrink-0">
            <div className="flex items-center gap-3">
              <button onClick={() => setIsMobileOpen(true)} className="p-2 text-gray-400 hover:text-white">
                <Menu size={24} />
              </button>
              <div className="bg-gradient-to-tr from-cyan-500 to-blue-500 w-8 h-8 rounded-lg flex items-center justify-center shadow-lg shadow-cyan-500/30">
                <span className="text-white font-black text-sm">N</span>
              </div>
            </div>
            <button onClick={logout} className="p-2 text-gray-400 hover:text-red-400">
              <LogOut size={20} />
            </button>
          </header>
        )}

        <div className="flex-1 overflow-y-auto no-scrollbar relative">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
