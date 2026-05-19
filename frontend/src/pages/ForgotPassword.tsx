import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Lock, ArrowLeft, Loader2 } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Call backend POST /api/auth/forgot-password
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001') + '/api/auth/forgot-password';
      const response = await axios.post(apiUrl, { email });
      // Navigate to /forgot-password/confirm passing email in state
      navigate('/forgot-password/confirm', { state: { email } });
    } catch (err: any) {
      console.error(err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('No account found with this email address.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060813] text-white flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-[#0b0e1b] border border-white/5 rounded-3xl p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="bg-cyan-500/10 w-12 h-12 rounded-full flex items-center justify-center mb-4">
            <Lock className="text-cyan-400" size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">NEXUS</h1>
          <h2 className="text-lg font-semibold text-slate-200 mt-2">Forgot Password?</h2>
          <p className="text-slate-400 text-xs mt-1 max-w-sm">
            Enter your email and we'll send you a link to reset your password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 ml-1">
              Email Address
            </label>
            <input 
              type="email" 
              placeholder="user@example.com" 
              value={email} 
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/[0.02] text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all text-sm placeholder:text-slate-600"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-xl text-center animate-in fade-in duration-300">
              {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={14} />
                Sending...
              </>
            ) : (
              'Send Reset Link'
            )}
          </button>

          <Link 
            to="/login" 
            className="flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-cyan-400 transition-colors font-medium mt-4 text-center"
          >
            <ArrowLeft size={14} />
            Back to Login
          </Link>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
