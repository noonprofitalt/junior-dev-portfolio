'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, AlertCircle, Home, Lock, Mail, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { saveAdminSession } from '@/utils/permissions';
import { useAuth } from '@/context/AuthContext';

export default function AdminLogin({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Sanitize email: trim and lowercase
    const targetEmail = email.trim().toLowerCase();

    // Strict email format validation: no shortcuts like 'anu' or 'staff' allowed
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(targetEmail)) {
      setError('Please enter your full official email address (e.g., anu@suharaagency.com).');
      setLoading(false);
      return;
    }

    try {
      let authenticated = false;
      let userRole: 'Admin' | 'Staff' = targetEmail === 'staff@suharaagency.com' ? 'Staff' : 'Admin';
      let userName = userRole === 'Admin' ? 'Anu Madam' : 'Staff Officer';
      let userId = `usr-${Date.now()}`;

      // 1. Server-side unified login (verifies Supabase Auth + sets HttpOnly session cookie in 1 request)
      let resStatus = 0;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: targetEmail, password: password.trim() })
        });
        resStatus = res.status;
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.session) {
            userRole = data.session.role;
            userName = data.session.name;
            userId = data.session.id;
            authenticated = true;
          }
        }
      } catch {
        // Network error — allow client Supabase fallback below
      }

      // 2. Fallback only if the server endpoint could not be reached
      if (!authenticated && resStatus === 0) {
        try {
          const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
            email: targetEmail,
            password: password.trim()
          });

          if (!authErr && authData?.user && authData?.session) {
            const userMeta = authData.user.user_metadata || {};
            const isStaff = userMeta.role === 'Staff' || targetEmail === 'staff@suharaagency.com';
            userRole = isStaff ? 'Staff' : 'Admin';
            userName = userMeta.name || userMeta.full_name || (userRole === 'Admin' ? 'Anu Madam' : 'Staff Officer');
            userId = authData.user.id;
            authenticated = true;
            if (authData.session.access_token) {
              await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ supabaseAccessToken: authData.session.access_token })
              }).catch(() => {});
            }
          }
        } catch {
          // ignore
        }
      }

      if (authenticated) {
        saveAdminSession({
          id: userId,
          email: targetEmail,
          name: userName,
          role: userRole,
        });
        login(targetEmail, userRole, userName);
        if (onSuccess) {
          onSuccess();
        } else {
          router.push('/');
        }
        return;
      }

      setError('Invalid email or password. Access is restricted to authorized personnel only.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f7] flex flex-col items-center justify-center p-4 sm:p-6 relative font-sans text-[#4b4b4b] selection:bg-[#d7ffb8] selection:text-[#58a700]">

      {/* Top navigation */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-center max-w-5xl mx-auto z-10">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Suhara Foreign Employment Agency - License L.L. 2185"
            className="h-10 w-auto object-contain shrink-0"
          />
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
            Staff Portal
          </span>
        </div>
        <Link 
          href="/" 
          className="w-8 h-8 rounded-xl border-2 border-[#e5e5e5] border-b-[3px] border-b-[#e5e5e5] bg-white text-[#777777] hover:text-[#4b4b4b] flex items-center justify-center hover:bg-[#f7f7f7] transition-all cursor-pointer"
          title="Home"
        >
          <Home className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="w-full max-w-sm relative z-10 transition-all duration-300">
        {/* Card */}
        <div className="duo-card p-5 sm:p-6 bg-white">
          {/* Header */}
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h1 className="text-base font-black tracking-tight text-[#4b4b4b]">Sign In</h1>
              <p className="text-xs text-[#777777] font-bold mt-0.5">
                Staff &amp; Executive Assessment Desk
              </p>
            </div>
            <div className="w-7 h-7 rounded-xl bg-[#ddf4ff] border border-[#84d8ff] text-[#1cb0f6] flex items-center justify-center">
              <Shield className="w-3.5 h-3.5" />
            </div>
          </div>

          {error && (
            <div className="mb-3.5 bg-[#ffdfe0] text-[#ff4b4b] border-2 border-[#ff4b4b] p-2.5 rounded-xl flex items-start gap-2 text-xs font-bold">
              <AlertCircle className="w-3.5 h-3.5 text-[#ff4b4b] shrink-0 mt-0.5" />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="input-label">
                Official Email Address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#afafaf]" />
                <input 
                  type="email" 
                  required 
                  autoComplete="email"
                  className="duo-input pl-8.5 pr-3 h-8.5"
                  placeholder="name@suharaagency.com" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                />
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="input-label">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#afafaf]" />
                <input 
                  type="password" 
                  required 
                  autoComplete="current-password"
                  className="duo-input pl-8.5 pr-3 h-8.5"
                  placeholder="••••••••" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              className="duo-btn duo-btn-green w-full h-8.5 mt-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Log In</span>
              )}
            </button>
          </form>
        </div>
        
        <p className="text-center text-[11px] text-[#afafaf] font-bold mt-5">
          © {new Date().getFullYear()} Suhara Foreign Employment Agency · License L.L. 2185
        </p>
      </div>
    </div>
  );
}
