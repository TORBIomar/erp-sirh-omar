import { createContext, useContext, useState, type ReactNode } from 'react';
import api from '../services/api';
import type { AuthResponse, RoleName } from '../types/sirh';

interface AuthUser {
  userId: number;
  email: string;
  roles: RoleName[];
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasAnyRole: (...roles: RoleName[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sirh_token'));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('sirh_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (email: string, password: string) => {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    const authUser: AuthUser = {
      userId: data.userId,
      email: data.email,
      roles: data.roles,
    };
    localStorage.setItem('sirh_token', data.token);
    localStorage.setItem('sirh_user', JSON.stringify(authUser));
    setToken(data.token);
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem('sirh_token');
    localStorage.removeItem('sirh_user');
    setToken(null);
    setUser(null);
  };

  const hasAnyRole = (...roles: RoleName[]) => {
    if (!user) return false;
    return roles.some((r) => user.roles.includes(r));
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, hasAnyRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}