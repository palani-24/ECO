import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('eco_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  // Zero-delay loading: if no token exists, immediately ready (loading: false) in 0ms!
  const [loading, setLoading] = useState(() => {
    try {
      return !!localStorage.getItem('token');
    } catch (e) {
      return false;
    }
  });

  // Check if user is logged in on load and sync fresh details in background
  useEffect(() => {
    let isMounted = true;
    const fetchUser = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        localStorage.removeItem('eco_user');
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const res = await api.get('/auth/profile', { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.data?.success && res.data?.data) {
          const freshData = res.data.data;
          localStorage.setItem('eco_user', JSON.stringify(freshData));
          if (isMounted) setUser(freshData);
        }
      } catch (err) {
        console.warn('Session check notice:', err.message);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('eco_user');
          if (isMounted) setUser(null);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchUser();
    return () => { isMounted = false; };
  }, []);

  const persistAuth = (data) => {
    const { token, ...userData } = data;
    localStorage.setItem('token', token);
    localStorage.setItem('eco_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  // Login
  const login = async (email, password, role) => {
    if (!password) {
      return { success: false, message: 'Please enter your password.' };
    }
    setLoading(true);
    const payload = {
      email,
      emailOrPhone: email,
      password,
      role
    };
    const isTransientGatewayError = (err) => {
      const status = err?.response?.status;
      return !err?.response || status === 502 || status === 503 || status === 504;
    };

    try {
      let res;
      try {
        res = await api.post('/auth/login', payload);
      } catch (firstErr) {
        if (!isTransientGatewayError(firstErr)) throw firstErr;
        // Retry once after brief backoff in case a serverless cold start timed out or reset.
        await new Promise((resolve) => setTimeout(resolve, 600));
        res = await api.post('/auth/login', payload);
      }
      if (res.data?.success) {
        const userData = persistAuth(res.data.data);
        return { success: true, user: userData };
      }
      return { success: false, message: res.data?.message || 'Login failed' };
    } catch (err) {
      // The server is the only authority for authentication. Offline or
      // unexpected failures must never fabricate a signed-in session.
      console.warn('API login request error:', err);
      const fallbackMessage = err?.response?.status >= 500
        ? 'Server is temporarily unavailable. Please try again in a moment.'
        : 'Unable to sign in right now. Please try again later.';
      return {
        success: false,
        message: err.response?.data?.message || fallbackMessage
      };
    } finally {
      setLoading(false);
    }
  };

  // Google Login / Signup (real Google OAuth)
  const googleLogin = async (credential, role = 'user') => {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { credential, role });
      if (res.data?.success) {
        const userData = persistAuth(res.data.data);
        return { success: true, user: userData, message: res.data?.message };
      }
      return { success: false, message: res.data?.message || 'Google login failed' };
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Google login failed';
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  // Signup
  const signup = async (userData) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', userData);
      if (res.data.success) {
        const { token, ...createdUser } = res.data.data;
        localStorage.setItem('token', token);
        localStorage.setItem('eco_user', JSON.stringify(createdUser));
        setUser(createdUser);
        return { success: true, user: createdUser };
      }
      return { success: false, message: 'Signup failed' };
    } catch (err) {
      const msg = err.response?.data?.message || 'Signup failed';
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('eco_user');
    setUser(null);
  };

  // Update profile
  const updateProfile = async (profileData) => {
    try {
      const endpoint = user.role === 'user' ? '/user/profile' : '/auth/profile'; // adjust for driver/admin update profile endpoints
      const res = await api.put(endpoint, profileData);
      if (res.data.success) {
        localStorage.setItem('eco_user', JSON.stringify(res.data.data));
        setUser(res.data.data);
        return { success: true };
      }
      return { success: false, message: 'Update failed' };
    } catch (err) {
      const msg = err.response?.data?.message || 'Update failed';
      return { success: false, message: msg };
    }
  };

  // Manage User Addresses (customers only)
  const addAddress = async (address) => {
    try {
      const res = await api.post('/user/addresses', { action: 'add', ...address });
      if (res.data.success) {
        setUser(prev => prev ? { ...prev, addresses: res.data.data } : null);
        return { success: true };
      }
      return { success: false, message: 'Failed to add address' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to add address' };
    }
  };

  const removeAddress = async (addressId) => {
    try {
      const res = await api.post('/user/addresses', { action: 'remove', addressId });
      if (res.data.success) {
        setUser(prev => prev ? { ...prev, addresses: res.data.data } : null);
        return { success: true };
      }
      return { success: false, message: 'Failed to remove address' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to remove address' };
    }
  };

  const setDefaultAddress = async (addressId) => {
    try {
      const res = await api.post('/user/addresses', { action: 'set_default', addressId });
      if (res.data.success) {
        setUser(prev => prev ? { ...prev, addresses: res.data.data } : null);
        return { success: true };
      }
      return { success: false, message: 'Failed to set default address' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to set default' };
    }
  };

  const updateUserPoints = (newPoints) => {
    setUser(prev => prev ? { ...prev, points: newPoints } : null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      googleLogin,
      signup, 
      logout, 
      updateProfile, 
      updateUserPoints,
      addAddress, 
      removeAddress, 
      setDefaultAddress 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
