import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Lock, Eye, EyeOff, Check, X, AlertTriangle, Loader2 } from 'lucide-react';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [isVerifying, setIsVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [email, setEmail] = useState('');
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  // Password requirements state
  const hasEightChars = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);
  const requirementsMet = hasEightChars && hasNumber && hasLetter;

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setIsVerifying(false);
        setTokenValid(false);
        return;
      }

      try {
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001') + `/api/auth/verify-reset-token?token=${token}`;
        const res = await axios.get(apiUrl);
        if (res.data.valid) {
          setTokenValid(true);
          setEmail(res.data.email || '');
        } else {
          setTokenValid(false);
        }
      } catch (err) {
        console.error(err);
        setTokenValid(false);
      } finally {
        setIsVerifying(false);
      }
    };

    verifyToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!requirementsMet) {
      setError('Please meet all password requirements.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001') + '/api/auth/reset-password';
      await axios.post(apiUrl, { token, password });
      
      // Navigate to /reset-password/success
      navigate('/reset-password/success');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 1. Token Verification loading state
  if (isVerifying) {
    return (
      <div className="min-h-screen bg-[#060813] text-white flex items-center justify-center p-6 font-sans">
        <div className="text-center space-y-3">
          <Loader2 className="animate-spin text-cyan-400 mx-auto" size={32} />
          <p className="text-slate-400 text-xs font-semibold">Verifying secure token...</p>
        </div>
      </div>
    );
  }

  // 2. Token invalid / expired error state
  if (!tokenValid) {
    return (
      <div className="min-h-screen bg-[#060813] text-white flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-[#0b0e1b] border border-white/5 rounded-3xl p-8 shadow-2xl text-center">
          <div className="flex flex-col items-center mb-6">
            <div className="bg-red-500/10 w-12 h-12 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="text-red-400 animate-pulse" size={24} />
            </div>
            <h1 className="text-xl font-bold text-white">Invalid Link</h1>
            <p className="text-slate-400 text-xs mt-3 leading-relaxed">
              This password reset link is invalid or has expired. Please request a new reset link.
            </p>
          </div>

          <div className="space-y-4">
            <Link 
              to="/forgot-password"
              className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 block text-center"
            >
              Request New Link
            </Link>

            <Link 
              to="/login"
              className="flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-cyan-400 transition-colors font-medium mt-4 text-center"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Active valid token password form entry
  return (
    <div className="min-h-screen bg-[#060813] text-white flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-[#0b0e1b] border border-white/5 rounded-3xl p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="bg-cyan-500/10 w-12 h-12 rounded-full flex items-center justify-center mb-4">
            <Lock className="text-cyan-400" size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">NEXUS</h1>
          <h2 className="text-lg font-semibold text-slate-200 mt-2">Create New Password</h2>
          {email && <p className="text-slate-500 text-xs mt-1">For {email}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 ml-1">
              New Password
            </label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                required 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 rounded-xl border border-white/10 bg-white/[0.02] text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all text-sm placeholder:text-slate-700"
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-400 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 ml-1">
              Confirm New Password
            </label>
            <div className="relative">
              <input 
                type={showConfirmPassword ? "text" : "password"} 
                required 
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 rounded-xl border border-white/10 bg-white/[0.02] text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all text-sm placeholder:text-slate-700"
              />
              <button 
                type="button" 
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-400 transition-colors"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Password requirements list */}
          <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4 text-xs space-y-2.5">
            <p className="text-slate-400 font-bold uppercase tracking-wide text-[9px]">Password requirements:</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${hasEightChars ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-slate-600'}`}>
                  {hasEightChars ? <Check size={10} /> : <X size={10} />}
                </span>
                <span className={hasEightChars ? 'text-slate-200' : 'text-slate-500'}>At least 8 characters</span>
              </div>

              <div className="flex items-center gap-2">
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${hasNumber ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-slate-600'}`}>
                  {hasNumber ? <Check size={10} /> : <X size={10} />}
                </span>
                <span className={hasNumber ? 'text-slate-200' : 'text-slate-500'}>At least 1 number</span>
              </div>

              <div className="flex items-center gap-2">
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${hasLetter ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-slate-600'}`}>
                  {hasLetter ? <Check size={10} /> : <X size={10} />}
                </span>
                <span className={hasLetter ? 'text-slate-200' : 'text-slate-500'}>At least 1 letter</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-xl text-center">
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
                Resetting Password...
              </>
            ) : (
              'Reset Password'
            )}
          </button>

          <Link 
            to="/login" 
            className="flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-cyan-400 transition-colors font-medium mt-4 text-center"
          >
            Back to Login
          </Link>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
