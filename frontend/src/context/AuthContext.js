import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem('aura_token');
    const saved = localStorage.getItem('aura_user');
    if (token && saved) {
      try {
        setUser(JSON.parse(saved));
      } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('aura_token', data.token);
    localStorage.setItem('aura_user',  JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('aura_token');
    localStorage.removeItem('aura_user');
    setUser(null);
  }, []);

  const hasRole = useCallback((...roles) => roles.includes(user?.role), [user]);

  const canAccess = useCallback((resource) => {
    if (!user) return false;
    const PERMS = {
      admin:              ['clients', 'invoices', 'users', 'dashboard', 'reports'],
      sales_manager:      ['clients', 'invoices', 'dashboard'],
      accountant:         ['invoices', 'dashboard', 'reports'],
      customer_support:   ['clients'],
      operations_manager: ['dashboard', 'clients', 'invoices', 'reports'],
    };
    return PERMS[user.role]?.includes(resource) ?? false;
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole, canAccess }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
