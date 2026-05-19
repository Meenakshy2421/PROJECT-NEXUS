import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useDeviceStore } from '../store/deviceStore';
import { Shield, Key, Trash2, Users, UsersRound, Clock, Plus, Copy, Check, QrCode, X } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

const Admin: React.FC = () => {
  const { user } = useAuthStore();
  const { devices, fetchDevices } = useDeviceStore();
  
  const [users, setUsers] = useState<any[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Guest Link creation state
  const [guestName, setGuestName] = useState('');
  const [guestHours, setGuestHours] = useState(24);
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  const [generatedGuestLink, setGeneratedGuestLink] = useState('');
  const [showQR, setShowQR] = useState(false);

  if (user?.role !== 'HOME_ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  useEffect(() => {
    fetchUsers();
    fetchInviteCode();
    fetchDevices();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/homes/users');
      setUsers(data.users);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchInviteCode = async () => {
    try {
      const { data } = await api.get('/homes/invite-code');
      setInviteCode(data.inviteCode);
    } catch (e) {
      console.error(e);
    }
  };

  const generateCode = async () => {
    try {
      const { data } = await api.post('/homes/invite-code');
      setInviteCode(data.inviteCode);
    } catch (e) {
      console.error(e);
    }
  };

  const copyCode = () => {
    if (inviteCode) {
      navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const deleteUser = async (id: string) => {
    if (!confirm("Are you sure you want to remove this user from the home?")) return;
    try {
      await api.delete(`/homes/users/${id}`);
      fetchUsers();
    } catch (e) {
      console.error('Failed to delete user', e);
    }
  };

  const createGuestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/homes/guest-link', {
        name: guestName,
        expiresHours: guestHours,
        allowedDevices: selectedDevices
      });
      setGeneratedGuestLink(`http://localhost:5173/guest-access?token=${data.token}`);
      setShowQR(true);
      fetchUsers();
    } catch(e) {
      alert("Failed to create guest link");
    }
  };

  const toggleDeviceSelection = (id: string) => {
    setSelectedDevices(prev => 
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    );
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        <header className="relative">
          <div className="absolute -top-10 -left-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl -z-10"></div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 flex items-center">
            <Shield className="mr-4 text-purple-400" size={36} />
            Family &amp; Guests
          </h1>
          <p className="text-gray-500 mt-3 text-lg max-w-2xl">
            Securely manage household members and temporary guest access passes with granular control.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Member Invite Section */}
          <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl flex flex-col items-center justify-center text-center transition-all hover:border-blue-500/30">
             <div className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <UsersRound className="text-blue-400" size={40} />
             </div>
             <h3 className="text-2xl font-bold mb-3 text-white">Member Invite Code</h3>
             <p className="text-gray-500 text-sm mb-8 max-w-xs leading-relaxed">
               Share this secure code with family members to grant them permanent access as Home Members.
             </p>
             
             {inviteCode ? (
               <div className="group relative">
                 <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                 <div className="relative flex items-center gap-3 bg-gray-800 p-3 pl-6 rounded-2xl border border-white/10 shadow-lg">
                   <span className="font-mono text-3xl font-black tracking-[0.2em] text-blue-400">{inviteCode}</span>
                   <button onClick={copyCode} className="p-3 bg-gray-700 hover:bg-gray-600 rounded-xl transition-all border border-white/10 group/btn">
                     {copied ? <Check size={20} className="text-green-400" /> : <Copy size={20} className="text-gray-400 group-hover/btn:text-blue-400" />}
                   </button>
                 </div>
               </div>
             ) : (
               <button onClick={generateCode} className="px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/25 active:scale-95">
                 Generate Secure Code
               </button>
             )}
             {inviteCode && (
               <button onClick={generateCode} className="mt-6 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-2">
                 <Plus size={14} /> Regenerate New Code
               </button>
             )}
          </div>

          {/* Guest Link Generation */}
          <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl transition-all hover:border-purple-500/30">
             <h3 className="text-2xl font-bold flex items-center mb-6 text-white">
                <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center mr-3">
                  <Clock className="text-purple-400" size={20} />
                </div>
                Create Guest Pass
             </h3>
             <form onSubmit={createGuestLink} className="space-y-4">
                <div className="flex gap-4">
                  <input required type="text" placeholder="Guest Name (e.g. Babysitter)" value={guestName} onChange={e => setGuestName(e.target.value)}
                    className="flex-1 p-3 bg-gray-800 text-white rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder:text-gray-600"
                  />
                  <select value={guestHours} onChange={e => setGuestHours(Number(e.target.value))}
                     className="w-32 py-3 px-2 bg-gray-800 text-white rounded-xl border border-white/10 focus:outline-none"
                  >
                     <option value={1}>1 Hour</option>
                     <option value={4}>4 Hours</option>
                     <option value={24}>24 Hours</option>
                     <option value={72}>3 Days</option>
                  </select>
                </div>
                
                <div className="max-h-40 overflow-y-auto p-4 bg-black/20 rounded-xl border border-white/5 grid grid-cols-2 lg:grid-cols-3 gap-2">
                  {devices.map(d => (
                    <label key={d.id} className="flex items-center gap-2 text-sm cursor-pointer hover:text-purple-400 text-gray-400">
                      <input type="checkbox" checked={selectedDevices.includes(d.id)} onChange={() => toggleDeviceSelection(d.id)} 
                        className="rounded border-gray-600 text-purple-500 focus:ring-purple-500 bg-gray-700"
                      />
                      <span className="truncate">{d.name}</span>
                    </label>
                  ))}
                  {devices.length === 0 && <span className="text-sm text-gray-600">No devices available.</span>}
                </div>

                <button type="submit" className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white font-bold rounded-xl shadow-md flex justify-center items-center gap-2">
                  <Plus size={20} /> Generate Shareable Link
                </button>
             </form>

             {generatedGuestLink && (
               <div className="mt-5 p-4 bg-purple-900/20 border border-purple-500/20 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs font-bold text-purple-400 uppercase tracking-wider">Guest Access Link</div>
                    <button 
                      onClick={() => setShowQR(!showQR)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-900/40 text-purple-400 rounded-lg text-xs font-bold hover:bg-purple-900/60 transition-all"
                    >
                      {showQR ? <><X size={12} /> Hide QR</> : <><QrCode size={12} /> Show QR</>}
                    </button>
                  </div>
                  
                  {showQR && (
                    <div className="flex flex-col items-center py-5 mb-3 bg-white rounded-xl shadow-inner">
                      <QRCodeSVG 
                        value={generatedGuestLink} 
                        size={256}
                        level="M"
                        includeMargin={true}
                        bgColor="#ffffff"
                        fgColor="#000000"
                      />
                      <p className="text-xs text-gray-500 mt-2">Scan to access as guest</p>
                    </div>
                  )}

                  <div className="break-all">
                    <a href={generatedGuestLink} target="_blank" rel="noreferrer" className="text-sm text-gray-300 hover:underline hover:text-purple-400 transition-colors">
                      {generatedGuestLink}
                    </a>
                  </div>
               </div>
             )}
          </div>
        </div>

        {/* Existing Users Matrix */}
        <div className="bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
          <div className="p-8 border-b border-white/5 bg-black/20 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center">
                <Users className="text-gray-400" size={20} />
              </div>
              <div>
                <h3 className="font-bold text-xl text-white">Home Access Matrix</h3>
                <p className="text-sm text-gray-500">View and manage all active access permissions</p>
              </div>
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
              {users.length} Active Users
            </div>
          </div>
          
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading members...</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-gray-600">No additional users in your home yet.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {users.map(u => (
                <div key={u.id} className="p-6 flex flex-col md:flex-row justify-between md:items-center hover:bg-white/[0.02] transition-colors">
                  <div className="mb-4 md:mb-0">
                    <div className="flex items-center space-x-3">
                      <h4 className="text-lg font-medium text-white">{u.name}</h4>
                      {u.role === 'GUEST' && (
                        <span className="px-2 py-1 bg-yellow-900/30 text-yellow-400 text-xs rounded-full font-medium border border-yellow-800/50 flex flex-center gap-1">
                          <Clock size={12} /> 
                          {new Date(u.expiresAt).getTime() < Date.now() ? 'Expired' : 'Active Guest'}
                        </span>
                      )}
                      {u.role === 'MEMBER' && (
                         <span className="px-2 py-1 bg-blue-900/30 text-blue-400 text-xs rounded-full font-medium border border-blue-800/50 flex flex-center gap-1">
                          <Key size={12} /> Member
                        </span>
                      )}
                    </div>
                    {u.role !== 'GUEST' && <p className="text-gray-500 text-sm mt-1">{u.email}</p>}
                    {u.role === 'GUEST' && <p className="text-gray-600 text-xs mt-1">Expires: {new Date(u.expiresAt).toLocaleString()}</p>}
                    <p className="text-gray-700 border-t border-white/5 mt-2 max-w-sm pt-2 text-xs">
                       Access to {u.allowedDevices?.length || 0} devices.
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={() => deleteUser(u.id)} 
                      className="px-5 py-2.5 text-sm font-bold text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500 rounded-xl transition-all duration-300 border border-red-500/20 hover:shadow-lg hover:shadow-red-500/20 active:scale-95"
                    >
                      Revoke Access
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admin;
