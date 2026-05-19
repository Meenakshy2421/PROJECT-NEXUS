import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const TuyaLink = () => {
  const [accessId, setAccessId] = useState('');
  const [accessSecret, setAccessSecret] = useState('');
  const [region, setRegion] = useState('us');
  const [uid, setUid] = useState('');
  const navigate = useNavigate();
  
  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/tuya/link', { accessId, accessSecret, region, uid });
      alert('Tuya account linked successfully');
      navigate('/profile');
    } catch (e: any) {
      alert("Failed to link with Tuya");
    }
  };

  return (
    <div className="p-8 min-h-screen flex items-center justify-center">
      <form onSubmit={handleLink} className="max-w-xl w-full mx-auto bg-gray-900/60 backdrop-blur-xl p-10 rounded-3xl border border-white/10 shadow-2xl shadow-black/40">
        <h2 className="text-3xl font-black mb-8 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Link Tuya Developer Account</h2>
        <label className="block mb-2 text-sm font-bold text-gray-500">Access ID (Client ID)</label>
        <input 
          placeholder="Access ID" value={accessId} onChange={e => setAccessId(e.target.value)}
          className="w-full mb-6 p-4 bg-black/20 text-white rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder:text-gray-700"
        />
        <label className="block mb-2 text-sm font-bold text-gray-500">Access Secret (Client Secret)</label>
        <input 
          type="password"
          placeholder="Access Secret" value={accessSecret} onChange={e => setAccessSecret(e.target.value)}
          className="w-full mb-6 p-4 bg-black/20 text-white rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder:text-gray-700"
        />
        <label className="block mb-2 text-sm font-bold text-gray-500">Tuya Data Center Region</label>
        <select 
          value={region} onChange={e => setRegion(e.target.value)}
          className="w-full mb-6 p-4 bg-black/20 text-white rounded-xl border border-white/10 focus:outline-none"
        >
          <option value="us" className="bg-gray-900">US Western Data Center (Americas)</option>
          <option value="eu" className="bg-gray-900">Central Europe Data Center</option>
          <option value="cn" className="bg-gray-900">China Data Center</option>
          <option value="in" className="bg-gray-900">India Data Center (Western Europe, India)</option>
        </select>
        <label className="block mb-2 text-sm font-bold text-gray-500">App UID (User ID From App)</label>
        <input 
          placeholder="User ID (e.g. az1234567890)" value={uid} onChange={e => setUid(e.target.value)}
          className="w-full mb-10 p-4 bg-black/20 text-white rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 placeholder:text-gray-700"
        />
        <button type="submit" className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 transition-all font-bold text-white rounded-xl shadow-lg shadow-cyan-500/20 active:scale-95">Connect to Tuya Cloud</button>
      </form>
    </div>
  );
};
export default TuyaLink;
