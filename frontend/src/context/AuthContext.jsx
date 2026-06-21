import React, { createContext, useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if token and user data are cached locally
    const token = localStorage.getItem('token');
    const cachedUser = localStorage.getItem('user');
    if (token && cachedUser) {
      try {
        setUser(JSON.parse(cachedUser));
        setIsAuthenticated(true);
      } catch (e) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { access_token } = response.data;
      
      localStorage.setItem('token', access_token);
      
      const userPayload = { email };
      localStorage.setItem('user', JSON.stringify(userPayload));
      
      setUser(userPayload);
      setIsAuthenticated(true);
      toast.success('Welcome back! Login successful.', {
        icon: '⚡',
        style: {
          borderRadius: '12px',
          background: '#1f2937',
          color: '#fff',
        },
      });
      return true;
    } catch (error) {
      const msg = error.response?.data?.detail || 'Incorrect email or password.';
      toast.error(msg, {
        style: {
          borderRadius: '12px',
          background: '#1f2937',
          color: '#fff',
        },
      });
      return false;
    }
  };

  const register = async (email, password) => {
    try {
      await api.post('/api/auth/register', { email, password });
      toast.success('Account created successfully! Please log in.', {
        icon: '🎉',
        style: {
          borderRadius: '12px',
          background: '#1f2937',
          color: '#fff',
        },
      });
      return true;
    } catch (error) {
      const msg = error.response?.data?.detail || 'Registration failed. Try again.';
      toast.error(msg, {
        style: {
          borderRadius: '12px',
          background: '#1f2937',
          color: '#fff',
        },
      });
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
    toast.success('Logged out successfully.', {
      style: {
        borderRadius: '12px',
        background: '#1f2937',
        color: '#fff',
      },
    });
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
