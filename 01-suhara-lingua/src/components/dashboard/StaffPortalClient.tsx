'use client';

import React, { useSyncExternalStore } from 'react';
import { useAuth } from '@/context/AuthContext';
import AdminLogin from '@/components/auth/AdminLogin';
import AdminDashboard from '@/components/dashboard/AdminDashboard';

const emptySubscribe = () => () => {};

export function StaffPortalClient() {
  const { isAuthenticated, isInitialized, user, isAdmin } = useAuth();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return (
      <AdminDashboard
        userEmail={user.email}
        userRole={user.role || (isAdmin ? 'Admin' : 'Staff')}
        userName={user.name || (user.role === 'Admin' ? 'Anu Madam' : 'Staff Officer')}
      />
    );
  }

  if (isInitialized && !isAuthenticated) {
    return <AdminLogin />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
