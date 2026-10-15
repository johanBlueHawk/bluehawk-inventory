import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  canEdit: boolean;
  canRetire: boolean;
  isAdmin: boolean;
  login: (u: string, p: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bh_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    api.getMe()
      .then(u => setUser(u))
      .catch(() => {
        localStorage.removeItem('bh_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (u: string, p: string) => {
    const res = await api.login(u, p);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem('bh_token');
    setUser(null);
  };



  const canEdit = user?.role !== 'consulta';
  const canRetire = user?.role === 'admin' || user?.role === 'encargado';
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, canEdit, canRetire, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
