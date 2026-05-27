import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../api';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'docente' | 'estudiante' | 'monitor';
  roles?: Array<'admin' | 'docente' | 'estudiante' | 'monitor'>;
  student_id?: string;
  gpa?: number;
  phone?: string;
  bio?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  switchRole: (role: User['role']) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.auth.me()
        .then(u => setUser(u))
        .catch(() => {
          localStorage.removeItem('token');
          setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.auth.login(email, password);
    localStorage.setItem('token', data.token);
    sessionStorage.removeItem('roleSelected');
    setToken(data.token);
    setUser(data.user);
  };

  const switchRole = async (role: User['role']) => {
    const data = await api.auth.switchRole(role);
    localStorage.setItem('token', data.token);
    sessionStorage.setItem('roleSelected', 'true');
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, switchRole, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
