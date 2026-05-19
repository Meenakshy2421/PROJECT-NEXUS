import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

const ResetPasswordSuccess = () => {
  return (
    <div className="min-h-screen bg-[#060813] text-white flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-[#0b0e1b] border border-white/5 rounded-3xl p-8 shadow-2xl text-center">
        <div className="flex flex-col items-center mb-6">
          <div className="bg-green-500/10 w-12 h-12 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="text-green-400" size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Password Reset!</h1>
          <p className="text-slate-300 text-sm mt-3 leading-relaxed">
            Your password has been successfully reset. You can now log in with your new password.
          </p>
        </div>

        <div className="mt-6">
          <Link 
            to="/login"
            className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 block text-center"
          >
            Go to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordSuccess;
