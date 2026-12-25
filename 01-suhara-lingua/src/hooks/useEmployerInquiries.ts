import { useState, useEffect, useCallback } from 'react';
import type { EmployerInquiry } from '../lib/supabase';
import { EmployerService } from '../services/api';
import { supabase } from '../lib/supabase';

export type { EmployerInquiry };

export function useEmployerInquiries() {
  const [inquiries, setInquiries] = useState<EmployerInquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInquiries = useCallback(async () => {
    try {
      const data = await EmployerService.fetchInquiries();
      setInquiries(data);
    } catch (err) {
      console.error('Failed to load employer inquiries:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const initTimer = setTimeout(() => {
      if (isMounted) void fetchInquiries();
    }, 0);

    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      const channelId = `inquiries_changes_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      channel = supabase
        .channel(channelId)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'employer_inquiries' },
          () => {
            if (isMounted) fetchInquiries();
          }
        )
        .subscribe();
    } catch (realtimeErr) {
      console.warn('Realtime subscription error in useEmployerInquiries:', realtimeErr);
    }

    return () => {
      isMounted = false;
      clearTimeout(initTimer);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [fetchInquiries]);

  const updateStatus = async (id: string, status: EmployerInquiry['status']) => {
    try {
      await EmployerService.updateStatus(id, status);
      setInquiries(prev => prev.map(inq => inq.id === id ? { ...inq, status } : inq));
    } catch (err) {
      console.error('Error updating inquiry status:', err);
      throw err;
    }
  };

  const deleteInquiry = async (id: string) => {
    try {
      await EmployerService.deleteInquiry(id);
      setInquiries(prev => prev.filter(inq => inq.id !== id));
    } catch (err) {
      console.error('Error deleting inquiry:', err);
      throw err;
    }
  };

  return { inquiries, loading, refreshInquiries: fetchInquiries, updateStatus, deleteInquiry };
}
