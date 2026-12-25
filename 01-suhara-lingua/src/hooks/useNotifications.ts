import { useState, useMemo } from 'react';
import type { LeadSubmission } from '../lib/supabase';
import type { EmployerInquiry } from './useEmployerInquiries';

export interface AppNotification {
  id: string;
  type: 'lead' | 'interview' | 'employer' | 'status';
  title: string;
  message: string;
  date: string;
  read: boolean;
  actionParams?: { tab: string; id?: string | number };
}

export function useNotifications(leads: LeadSubmission[]) {
  const [readStateMap, setReadStateMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('Suhara_notifications_read') || '{}');
    } catch {
      return {};
    }
  });

  const notifications = useMemo(() => {
    const generated: AppNotification[] = [];
    const now = new Date();

    // 1. New Leads in last 24h
    leads.forEach(l => {
      if (!l.created_at) return;
      const created = new Date(l.created_at);
      const diffMs = now.getTime() - created.getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);

      if (diffHrs < 24 && l.status === 'New') {
        generated.push({
          id: `lead-${l.id}`,
          type: 'lead',
          title: 'New Candidate Registration',
          message: `${l.first_name || 'Candidate'} ${l.last_name || ''} applied via ${l.traffic_source || 'Online Form'} for ${l.job_category || 'General'}.`.trim(),
          date: l.created_at,
          read: !!readStateMap[`lead-${l.id}`],
          actionParams: { tab: 'candidates', id: l.id }
        });
      }

      // 2. Upcoming Interviews (next 24h)
      if (l.interview_date && l.interview_status === 'Scheduled') {
        const iDate = new Date(l.interview_date);
        const iDiffHrs = (iDate.getTime() - now.getTime()) / (1000 * 60 * 60);
        if (iDiffHrs > 0 && iDiffHrs < 24) {
          generated.push({
            id: `int-${l.id}`,
            type: 'interview',
            title: 'Upcoming Interview',
            message: `Interview scheduled with ${l.first_name || 'Candidate'} in ${Math.round(iDiffHrs)} hours.`,
            date: l.interview_date,
            read: !!readStateMap[`int-${l.id}`],
            actionParams: { tab: 'candidates', id: l.id }
          });
        }
      }

      // 3. Status changes
      if (l.updated_at && l.updated_at !== l.created_at) {
        const uDiffHrs = (now.getTime() - new Date(l.updated_at).getTime()) / (1000 * 60 * 60);
        if (uDiffHrs < 24 && l.status === 'Hired') {
          generated.push({
            id: `status-${l.id}`,
            type: 'status',
            title: 'Candidate Placed',
            message: `${l.first_name || 'Candidate'} has been successfully hired.`,
            date: l.updated_at,
            read: !!readStateMap[`status-${l.id}`],
            actionParams: { tab: 'candidates', id: l.id }
          });
        }
      }
    });

    // 4. Employer Inquiries (from localstorage)
    try {
      const stored = localStorage.getItem('Suhara_employers') || localStorage.getItem('suhara_employers') || localStorage.getItem('GlobalWorkforce_employers');
      if (stored) {
        const employers: EmployerInquiry[] = JSON.parse(stored);
        employers.forEach(e => {
          if (e.status === 'New') {
            const dateStr = e.date || e.created_at || new Date().toISOString();
            const eDate = new Date(dateStr);
            const eDiffHrs = (now.getTime() - eDate.getTime()) / (1000 * 60 * 60);
            if (eDiffHrs < 48) {
              generated.push({
                id: `emp-${e.id}`,
                type: 'employer',
                title: 'New B2B Inquiry',
                message: `${e.company || 'Employer'} submitted a new staffing request.`,
                date: dateStr,
                read: !!readStateMap[`emp-${e.id}`],
                actionParams: { tab: 'employers' }
              });
            }
          }
        });
      }
    } catch {
      // ignore storage parse error
    }

    // Sort by most recent
    return generated.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [leads, readStateMap]);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  const markAsRead = (id: string) => {
    setReadStateMap(prev => {
      const next = { ...prev, [id]: true };
      try {
        localStorage.setItem('Suhara_notifications_read', JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const markAllAsRead = () => {
    setReadStateMap(prev => {
      const next = { ...prev };
      notifications.forEach(n => {
        next[n.id] = true;
      });
      try {
        localStorage.setItem('Suhara_notifications_read', JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  return { notifications, unreadCount, markAsRead, markAllAsRead };
}
