import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useThemeStore } from '../store/themeStore';
import { Home, Key } from 'lucide-react';

const Register = () => {
  const [role, setRole] = useState<'HOME_ADMIN' | 'MEMBER'>('HOME_ADMIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [homeName, setHomeName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const navigate = useNavigate();
  const { isDarkMode } = useThemeStore();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords don't match");
      return;
    }

    try {
      await api.post('/auth/register', { 
        name, 
        email, 
        password, 
        role,
        homeName: role === 'HOME_ADMIN' ? homeName : undefined,
        inviteCode: role === 'MEMBER' ? inviteCode : undefined
      });
      navigate('/login');
    } catch (e: any) {
      alert(e.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-300 ${isDarkMode ? 'bg-gray-950 text-white' : 'bg-gray-100 text-gray-900'}`}>
      <form onSubmit={handleRegister} className={`p-8 rounded-2xl w-full max-w-md border shadow-xl ${isDarkMode ? 'bg-gray-900 border-gray-800 shadow-cyan-900/10' : 'bg-white border-gray-200 shadow-cyan-500/5'}`}>
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold tracking-tight mb-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Join Nexus</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Create your smart home account</p>
        </div>

        <div className="flex gap-2 mb-6">
          <button type="button" onClick={() => setRole('HOME_ADMIN')} className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${role === 'HOME_ADMIN' ? 'bg-cyan-500 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
            <Home size={18} /> Owner
          </button>
          <button type="button" onClick={() => setRole('MEMBER')} className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${role === 'MEMBER' ? 'bg-cyan-500 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
            <Key size={18} /> Member
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <input required type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)}
            className={`w-full p-4 rounded-xl border transition-all placeholder:text-gray-400 ${isDarkMode ? 'bg-gray-800 text-white border-gray-700 focus:ring-cyan-500' : 'bg-gray-50 text-gray-900 border-gray-200 focus:ring-cyan-500 focus:outline-none focus:ring-2'}`}
          />
          <input required type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)}
            className={`w-full p-4 rounded-xl border transition-all placeholder:text-gray-400 ${isDarkMode ? 'bg-gray-800 text-white border-gray-700 focus:ring-cyan-500' : 'bg-gray-50 text-gray-900 border-gray-200 focus:ring-cyan-500 focus:outline-none focus:ring-2'}`}
          />
          <input required type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
            className={`w-full p-4 rounded-xl border transition-all placeholder:text-gray-400 ${isDarkMode ? 'bg-gray-800 text-white border-gray-700 focus:ring-cyan-500' : 'bg-gray-50 text-gray-900 border-gray-200 focus:ring-cyan-500 focus:outline-none focus:ring-2'}`}
          />
          <input required type="password" placeholder="Confirm Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
            className={`w-full p-4 rounded-xl border transition-all placeholder:text-gray-400 ${isDarkMode ? 'bg-gray-800 text-white border-gray-700 focus:ring-cyan-500' : 'bg-gray-50 text-gray-900 border-gray-200 focus:ring-cyan-500 focus:outline-none focus:ring-2'}`}
          />
          
          <div className="h-px w-full bg-gray-200 dark:bg-gray-800 my-4" />

          {role === 'HOME_ADMIN' ? (
            <input required type="text" placeholder="Your Home Name (e.g. Smith Residence)" value={homeName} onChange={e => setHomeName(e.target.value)}
              className={`w-full p-4 rounded-xl border transition-all ${isDarkMode ? 'bg-cyan-900/20 text-cyan-100 border-cyan-800 placeholder:text-cyan-400/50' : 'bg-cyan-50 text-cyan-900 border-cyan-200 placeholder:text-cyan-700/50 focus:outline-none focus:ring-2 focus:ring-cyan-500'}`}
            />
          ) : (
            <input required type="text" placeholder="Invitation Code" value={inviteCode} onChange={e => setInviteCode(e.target.value)}
              className={`w-full p-4 rounded-xl border transition-all ${isDarkMode ? 'bg-purple-900/20 text-purple-100 border-purple-800 placeholder:text-purple-400/50' : 'bg-purple-50 text-purple-900 border-purple-200 placeholder:text-purple-700/50 focus:outline-none focus:ring-2 focus:ring-purple-500'}`}
            />
          )}
        </div>

        <button type="submit" className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/30 transition-all hover:-translate-y-0.5">
          Create Account
        </button>

        <p className="text-center mt-6 text-sm text-gray-500 dark:text-gray-400">
          Already have an account? <Link to="/login" className="text-cyan-500 hover:underline">Log in</Link>
        </p>
      </form>
    </div>
  );
};
export default Register;
