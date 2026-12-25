'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserRole, AdminSession, AuthContextType } from '@/types/auth';
import { getStoredAdminSession, saveAdminSession, clearAdminSession } from '@/utils/permissions';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Synchronous initialization on client eliminates login screen flash on refresh & new tabs
  const [user, setUser] = useState<AdminSession | null>(() => {
    if (typeof window !== 'undefined') {
      return getStoredAdminSession();
    }
    return null;
  });
  const [isInitialized, setIsInitialized] = useState<boolean>(() => {
    return typeof window !== 'undefined';
  });

  const refreshSession = useCallback(() => {
    const session = getStoredAdminSession();
    setUser(session);
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'suhara_admin_session') {
        refreshSession();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshSession]);

  const login = useCallback((email: string, explicitRole?: UserRole, name?: string) => {
    const targetEmail = email.trim().toLowerCase();
    const isStaff = explicitRole ? explicitRole === 'Staff' : targetEmail.includes('staff');
    const role: UserRole = isStaff ? 'Staff' : 'Admin';
    const defaultName = role === 'Admin' ? 'Anu Madam' : 'Staff Officer';

    const session: AdminSession = {
      id: `usr-${Date.now()}`,
      email: targetEmail,
      name: name || defaultName,
      role,
      timestamp: Date.now(),
    };

    saveAdminSession(session);
    setUser(session);
  }, []);

  const logout = useCallback(() => {
    clearAdminSession();
    setUser(null);
  }, []);

  const role: UserRole = user?.role === 'Staff' ? 'Staff' : 'Admin';
  const isAdmin = user ? role === 'Admin' : false;
  const isStaff = user ? role === 'Staff' : false;
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAdmin,
        isStaff,
        isAuthenticated,
        isInitialized,
        login,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
