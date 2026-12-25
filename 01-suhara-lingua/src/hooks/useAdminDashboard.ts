import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { LeadService, TemplateService } from '../services/api';
import type { LeadSubmission, WhatsAppTemplate } from '../lib/supabase';
import { supabase } from '../lib/supabase';

// In-memory module cache for instant, zero-lag UI rendering (<0.1ms)
let globalLeadsCache: LeadSubmission[] | null = null;
let globalTemplatesCache: WhatsAppTemplate[] | null = null;

export function useAdminDashboard() {
  const [leads, setLeads] = useState<LeadSubmission[]>(globalLeadsCache || []);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>(globalTemplatesCache || []);
  const [loading, setLoading] = useState(!globalLeadsCache);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchLeads = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const data = await LeadService.fetchLeads();
      globalLeadsCache = data;
      setLeads(data || []);
      setError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch leads';
      console.error('useAdminDashboard fetchLeads error:', err);
      setError(msg);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
    }
  }, []);

  const fetchTemplates = useCallback(async () => {
    try {
      const data = await TemplateService.fetchTemplates();
      globalTemplatesCache = data;
      setTemplates(data || []);
    } catch (err: unknown) {
      console.warn('Failed to fetch templates:', err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      if (!globalLeadsCache) setLoading(true);
      await Promise.all([fetchLeads(), fetchTemplates()]);
      if (isMounted) setLoading(false);
    };

    init();

    // Listen to Supabase Auth state changes to immediately re-sync data on sign-in or token refresh
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        fetchLeads();
        fetchTemplates();
      }
    });

    // Supabase Realtime subscription for instant auto-refresh
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      const channelName = `admin_db_changes_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'lead_submissions' },
          () => {
            if (isMounted) fetchLeads();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'whatsapp_templates' },
          () => {
            if (isMounted) fetchTemplates();
          }
        )
        .subscribe();
    } catch (realtimeErr) {
      console.warn('Realtime subscription error in useAdminDashboard:', realtimeErr);
    }

    return () => {
      isMounted = false;
      authSub.unsubscribe();
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [fetchLeads, fetchTemplates]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const total = leads.length;
    const withPassport = leads.filter(l => l.has_passport).length;
    const experienced = leads.filter(l => l.has_experience).length;
    
    return {
      total,
      today: leads.filter(l => (l.created_at || '').startsWith(today)).length,
      passportPercent: total > 0 ? Math.round((withPassport / total) * 100) : 0,
      expCount: experienced,
      freshCount: total - experienced,
      newLeads: leads.filter(l => l.status === 'New').length
    };
  }, [leads]);

  return {
    leads,
    setLeads,
    templates,
    loading,
    error,
    stats,
    refreshLeads: fetchLeads,
    refreshTemplates: fetchTemplates
  };
}
