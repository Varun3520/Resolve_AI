import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { User } from '../types';
import { login as apiLogin, register as apiRegister, setAuthToken } from '../lib/api';

/**
 * Authentication Context for ResolveAI
 * Provides authenticated session persistence, JWT token synchronization,
 * role-based route protection, and authentication actions.
 */

interface AuthContextType {
  user: User | null;
  role: 'guest' | 'admin' | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<User>;
  register: (userData: { name: string; email: string; password?: string; roomNumber?: string }) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'resolveai_user_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check persisted session
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY) || localStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.id && parsed.role) {
          setUser(parsed);
          if (parsed.token) {
            setAuthToken(parsed.token);
          }
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(parsed));
        }
      }
    } catch (e) {
      console.error('Failed to parse auth state:', e);
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem('user');
      setAuthToken(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password?: string): Promise<User> => {
    const loggedInUser = await apiLogin(email, password);
    setUser(loggedInUser);
    if (loggedInUser.token) {
      setAuthToken(loggedInUser.token);
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(loggedInUser));
    localStorage.setItem('user', JSON.stringify(loggedInUser));
    
    if (loggedInUser.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else {
      navigate('/guest/dashboard', { replace: true });
    }
    return loggedInUser;
  };

  const register = async (userData: { name: string; email: string; password?: string; roomNumber?: string }): Promise<User> => {
    const newUser = await apiRegister({ ...userData, role: 'guest' });
    setUser(newUser);
    if (newUser.token) {
      setAuthToken(newUser.token);
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    localStorage.setItem('user', JSON.stringify(newUser));
    navigate('/guest/dashboard', { replace: true });
    return newUser;
  };

  const logout = () => {
    setUser(null);
    setAuthToken(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user && user.id),
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Route Guard enforcing role-based access control (RBAC).
 * - If unauthenticated: redirects to /login with origin path.
 * - If guest tries to access admin route: redirects to /guest/dashboard.
 * - If admin tries to access guest route: redirects to /admin/dashboard.
 */
export function ProtectedRoute({
  allowedRole,
  children,
}: {
  allowedRole: 'guest' | 'admin';
  children: React.ReactElement;
}) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background text-on-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="font-label-caps text-xs uppercase tracking-widest text-on-surface-variant">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRole === 'admin' && user.role !== 'admin') {
    return <Navigate to="/guest/dashboard" replace />;
  }

  if (allowedRole === 'guest' && user.role !== 'guest') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}

/**
 * Public route guard for Login / Register pages:
 * If user is already authenticated, redirect them to their respective dashboard.
 */
export function PublicRoute({ children }: { children: React.ReactElement }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/guest/dashboard'} replace />;
  }

  return children;
}
