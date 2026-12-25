import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { saveAdminSession, clearAdminSession } from './utils/permissions';
import LeadForm from './pages/LeadForm';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';

function AdminRoute() {
  const { user, refreshSession } = useAuth();
  // Always begin in checkingAuth mode to eliminate race conditions with Supabase client token recovery
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true);

  useEffect(() => {
    // Purge legacy dev bypass flags from storage
    localStorage.removeItem('admin_bypass');

    let isMounted = true;
    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        if (!isMounted) return;
        if (!session) {
          clearAdminSession();
          refreshSession();
          setCheckingAuth(false);
          return;
        }

        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, full_name')
            .eq('id', session.user.id)
            .maybeSingle();

          const userMeta = session.user.user_metadata || {};
          const isStaff = profile?.role === 'Staff' || userMeta.role === 'Staff' || session.user.email?.includes('staff');
          const assignedRole = isStaff ? 'Staff' : 'Admin';
          const displayName = profile?.full_name || userMeta.name || userMeta.full_name || (assignedRole === 'Admin' ? 'Anu Madam' : 'Staff Officer');

          saveAdminSession({
            id: session.user.id,
            email: session.user.email || '',
            name: displayName,
            role: assignedRole,
          });
          refreshSession();
        } catch {
          // Fallback to safe defaults
          if (session.user.email) {
            const isStaff = session.user.email.includes('staff');
            saveAdminSession({
              id: session.user.id,
              email: session.user.email,
              name: isStaff ? 'Staff Officer' : 'Anu Madam',
              role: isStaff ? 'Staff' : 'Admin',
            });
            refreshSession();
          }
        } finally {
          if (isMounted) {
            setCheckingAuth(false);
          }
        }
      })
      .catch((err) => {
        console.warn('Session check error:', err);
        if (isMounted) {
          setCheckingAuth(false);
        }
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT' || !session) {
        clearAdminSession();
        refreshSession();
        return;
      }

      if (session.user?.email) {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, full_name')
            .eq('id', session.user.id)
            .maybeSingle();

          const userMeta = session.user.user_metadata || {};
          const isStaff = profile?.role === 'Staff' || userMeta.role === 'Staff' || session.user.email.includes('staff');
          const assignedRole = isStaff ? 'Staff' : 'Admin';
          const displayName = profile?.full_name || userMeta.name || userMeta.full_name || (assignedRole === 'Admin' ? 'Anu Madam' : 'Staff Officer');

          saveAdminSession({
            id: session.user.id,
            email: session.user.email,
            name: displayName,
            role: assignedRole,
          });
          refreshSession();
        } catch {
          // Safe fallback
          const isStaff = session.user.email.includes('staff');
          saveAdminSession({
            id: session.user.id,
            email: session.user.email,
            name: isStaff ? 'Staff Officer' : 'Anu Madam',
            role: isStaff ? 'Staff' : 'Admin',
          });
          refreshSession();
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [refreshSession]);

  if (checkingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return user ? (
    <AdminDashboard 
      userEmail={user.email} 
      userRole={user.role} 
      userName={user.name} 
    />
  ) : (
    <AdminLogin />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <div className="app-container min-h-screen">
        <Routes>
          <Route path="/" element={<LeadForm />} />
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="/admin/*" element={<AdminRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}
