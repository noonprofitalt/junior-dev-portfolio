import { supabase } from '../lib/supabase';

export const AuditLogger = {
  async log(userEmail: string, action: string, targetId?: string | number, details?: unknown, role?: string) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('audit_logs').insert([{
        user_id: session?.user?.id || null,
        action: `${action} ${targetId ? `(Target: ${targetId})` : ''}`,
        details: { userEmail, role: role || 'Staff', details: details || {} },
        created_at: new Date().toISOString()
      }]);
    } catch (err) {
      console.warn('Audit logging warning:', err);
    }
  }
};
