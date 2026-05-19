import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle, ArrowLeft, Loader2 } from 'lucide-react';

const ForgotPasswordConfirm = () => {
  const location = useLocation();
  const email = location.state?.email || 'your email address';
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleResend = async () => {
    if (!email || email === 'your email address') {
      setErrorMsg('No email address context found. Please request again.');
      return;
    }

    setLoading(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001') + '/api/auth/forgot-password';
      const response = await axios.post(apiUrl, { email });
      
      setStatusMsg('A new reset link has been dispatched to your email.');
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Failed to dispatch email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060813] text-white flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-[#0b0e1b] border border-white/5 rounded-3xl p-8 shadow-2xl text-center">
        <div className="flex flex-col items-center mb-6">
          <div className="bg-green-500/10 w-12 h-12 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="text-green-400" size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Check Your Email</h1>
          <p className="text-slate-300 text-sm mt-3 leading-relaxed">
            We've sent a password reset link to <strong className="text-cyan-400 font-semibold">{email}</strong>
          </p>
          <p className="text-slate-400 text-xs mt-3 leading-relaxed">
            Didn't receive the email? Check your spam folder or try again.
          </p>
        </div>

        <div className="space-y-4 mt-6">

          {statusMsg && (
            <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold rounded-xl animate-in fade-in duration-300">
              {statusMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-xl animate-in fade-in duration-300">
              {errorMsg}
            </div>
          )}

          <button 
            onClick={handleResend}
            disabled={loading}
            className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={14} />
                Resending...
              </>
            ) : (
              'Resend Email'
            )}
          </button>

          <Link 
            to="/login" 
            className="flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-cyan-400 transition-colors font-medium mt-4 text-center"
          >
            <ArrowLeft size={14} />
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordConfirm;
