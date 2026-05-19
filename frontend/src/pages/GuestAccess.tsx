import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const GuestAccess: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  
  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      try {
        // Decode payload to get dummy user info
        const payload = JSON.parse(atob(token.split('.')[1]));
        const user = {
          id: payload.id,
          email: payload.email,
          role: payload.role || 'GUEST',
          homeId: payload.homeId,
          expiresAt: payload.exp ? new Date(payload.exp * 1000).toISOString() : null
        };
        
        setAuth(user, token);
        navigate('/dashboard');
      } catch (e) {
        alert("Invalid guest token");
        navigate('/login');
      }
    } else {
      navigate('/login');
    }
  }, [searchParams, navigate, setAuth]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">
      <div className="text-xl animate-pulse">Setting up your secure guest pass...</div>
    </div>
  );
};

export default GuestAccess;
