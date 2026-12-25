'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { DEFAULT_AGENCY_CONFIG } from '@/utils/agencyConfig';
import { Shield, Mail, Lock, Loader2, AlertCircle, Sparkles, Building2, Phone } from 'lucide-react';
import Image from 'next/image';

interface StaffLoginModalProps {
  onSuccess?: () => void;
}

export function StaffLoginModal({ onSuccess }: StaffLoginModalProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const targetEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(targetEmail)) {
      setError('Please enter a valid official email address (e.g. anu@suharaagency.com).');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password })
      });

      const data = await res.json();
      if (data.success && data.session) {
        login(data.session.email, data.session.role, data.session.name);
        if (onSuccess) onSuccess();
      } else {
        setError(data.error || 'Authentication failed. Please verify credentials.');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (presetEmail: string, presetPass: string) => {
    setEmail(presetEmail);
    setPassword(presetPass);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0e2246]/80 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Container Card */}
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-2xl p-6 sm:p-8 relative animate-in fade-in zoom-in-95 duration-200">
        
        {/* Official Agency Header */}
        <div className="flex items-center gap-3.5 pb-5 mb-5 border-b border-slate-100">
          <img 
            src="/logo.png" 
            alt="Suhara Agency" 
            className="h-10 w-auto object-contain shrink-0" 
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 tracking-tight truncate">
                {DEFAULT_AGENCY_CONFIG.name}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
              <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-mono text-[10px] font-bold">
                {DEFAULT_AGENCY_CONFIG.license}
              </span>
              <span>Assessment Portal</span>
            </div>
          </div>
        </div>

        {/* Portal Subtitle */}
        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Staff & Officer Sign In
          </h1>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Enter your official Suhara Agency credentials to access the candidate testing dashboard and evaluation tools.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="leading-snug">{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Official Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@suharaagency.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="duo-btn duo-btn-green w-full py-3 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Verifying Credentials...</span>
              </>
            ) : (
              <>
                <Shield className="w-4 h-4" />
                <span>Authenticate &amp; Enter Portal</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Switcher (Preset Personas) */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-mono">
              <Sparkles className="w-3 h-3 text-blue-600" />
              Quick Demo Personas
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelectPreset('anu@suharaagency.com', 'suhara2026')}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/90 text-left transition cursor-pointer group"
            >
              <div className="text-xs font-bold text-blue-700 group-hover:underline">
                👑 Anu Madam
              </div>
              <div className="text-[10px] text-slate-500 font-mono">Executive Admin</div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset('staff@suharaagency.com', 'suhara2026')}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/90 text-left transition cursor-pointer group"
            >
              <div className="text-xs font-bold text-slate-800 group-hover:underline">
                💼 Staff Officer
              </div>
              <div className="text-[10px] text-slate-500 font-mono">Branch Operations</div>
            </button>
          </div>
        </div>

        {/* Agency Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-500">
            {DEFAULT_AGENCY_CONFIG.address}
          </p>
          <div className="flex items-center justify-center gap-3 text-[10px] text-slate-400 mt-1 font-mono">
            <span>Hotline: {DEFAULT_AGENCY_CONFIG.hotline}</span>
            <span>•</span>
            <span>WhatsApp: {DEFAULT_AGENCY_CONFIG.whatsapp}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
