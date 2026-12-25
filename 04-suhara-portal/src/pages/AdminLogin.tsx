import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { Loader2, AlertCircle, Home, Lock, Mail, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { saveAdminSession } from '../utils/permissions';

export default function AdminLogin() {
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
      // 1. Authenticate with Supabase Auth (issues genuine signed JWT session)
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password: password.trim()
      });

      if (!authErr && authData?.user && authData?.session) {
        // Query verified profile role from database
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name')
          .eq('id', authData.user.id)
          .maybeSingle();

        const userMeta = authData.user.user_metadata || {};
        const isStaff = profile?.role === 'Staff' || userMeta.role === 'Staff' || targetEmail === 'staff@suharaagency.com';
        const assignedRole = isStaff ? 'Staff' : 'Admin';
        const defaultName = assignedRole === 'Admin' ? 'Anu Madam' : 'Staff Officer';

        saveAdminSession({
          id: authData.user.id,
          email: authData.user.email || targetEmail,
          name: profile?.full_name || userMeta.name || userMeta.full_name || defaultName,
          role: assignedRole,
        });
        window.location.reload();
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
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 relative font-sans text-slate-900 selection:bg-slate-200 selection:text-slate-900">

      {/* Top navigation */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-center max-w-5xl mx-auto z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1d4076] text-white flex items-center justify-center font-bold text-xs shadow-xs">
            S
          </div>
          <div>
            <span className="text-xs font-semibold tracking-tight text-slate-900 block">Suhara Agency</span>
            <span className="text-[10px] text-slate-500 block font-medium">Govt. License L.L. 2185</span>
          </div>
        </div>
        <Link 
          to="/" 
          className="text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1.5 py-1.5 px-3 rounded-lg hover:bg-slate-100 border border-slate-200 transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Public Form</span>
        </Link>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-sm relative z-10"
      >
        {/* Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-lg shadow-slate-200/50">
          {/* Header */}
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign In</h1>
              <p className="text-xs text-slate-500 mt-1">
                Suhara Staff & Admin Portal
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#1d4076]" />
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium overflow-hidden"
              >
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="leading-snug">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Official Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email" 
                  required 
                  autoComplete="email"
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 h-10 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all placeholder:text-slate-400"
                  placeholder="name@suharaagency.com" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                />
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="password" 
                  required 
                  autoComplete="current-password"
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 h-10 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all placeholder:text-slate-400"
                  placeholder="••••••••" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              className="w-full bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl h-10 font-medium transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 text-xs shadow-sm mt-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-300" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>
        </div>
        
        <p className="text-center text-[11px] text-slate-400 mt-6">
          © {new Date().getFullYear()} Suhara Foreign Employment Agency · Kurunegala, Sri Lanka
        </p>
      </motion.div>
    </div>
  );
}
