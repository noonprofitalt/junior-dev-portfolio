import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { 
  type UserRole, 
  type AdminSession, 
  PERMISSIONS, 
  getStoredAdminSession, 
  clearAdminSession 
} from '../utils/permissions';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: AdminSession | null;
  role: UserRole;
  isAdmin: boolean;
  isStaff: boolean;
  permissions: typeof PERMISSIONS;
  logout: () => Promise<void>;
  refreshSession: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminSession | null>(() => getStoredAdminSession());

  const refreshSession = useCallback(() => {
    setUser(getStoredAdminSession());
  }, []);

  const logout = useCallback(async () => {
    clearAdminSession();
    setUser(null);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Supabase sign out error:', err);
    }
    window.location.href = '/admin';
  }, []);

  useEffect(() => {
    // Listen for storage changes across tabs
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'suhara_admin_session') {
        refreshSession();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshSession]);

  const role: UserRole = user?.role === 'Staff' ? 'Staff' : 'Admin';
  const isAdmin = user ? role === 'Admin' : false;
  const isStaff = user ? role === 'Staff' : false;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAdmin,
        isStaff,
        permissions: PERMISSIONS,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
