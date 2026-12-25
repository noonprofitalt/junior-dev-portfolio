import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Job } from '../lib/supabase';
import { JobService } from '../services/api';
import { supabase } from '../lib/supabase';

const DEFAULT_JOBS: Job[] = [
  {
    id: 1, title: 'Care Giver (Nursing Home)', company: 'Suhara Foreign Employment Agency',
    location: 'Croatia', country: 'Croatia', industry: 'Healthcare & Caregiving',
    contract_type: 'Permanent', salary: '1000', currency: 'EUR', vacancies: 150,
    gender: 'Any',
    description: 'We are recruiting 150 dedicated Care Givers (125 Female, 25 Male) for Nursing Homes in Croatia.\n\n• Assist residents with daily living activities\n• Monitor and report health changes\n• Maintain cleanliness and hygiene standards\n• Provide emotional support and companionship',
    requirements: '• Valid passport\n• Age: 21-45 years\n• Basic English communication skills\n• Caregiving experience preferred\n• Physically fit and healthy',
    benefits: '• Free accommodation provided\n• Free medical insurance\n• Monthly allowance\n• Annual return flight ticket\n• Visa and work permit arranged',
    status: 'Published', is_urgent: true,
    created_at: '2026-03-20T08:00:00Z', updated_at: '2026-03-20T08:00:00Z'
  },
  {
    id: 2, title: 'Heavy Vehicle Driver', company: 'Suhara Foreign Employment Agency',
    location: 'Romania', country: 'Romania', industry: 'Logistics & Driving',
    contract_type: 'Permanent', salary: '3000', currency: 'RON', vacancies: 125,
    gender: 'Male',
    description: 'Urgently hiring 125 Heavy Vehicle Drivers for Romania.\n\n• Transport goods across Romania and EU countries\n• Maintain vehicle logs and delivery schedules\n• Ensure cargo safety and compliance',
    requirements: '• Valid heavy vehicle driving license (Category C or CE)\n• Minimum 2 years professional driving experience\n• Valid passport\n• Age: 25-50 years\n• Clean driving record',
    benefits: '• Free accommodation\n• Monthly allowance\n• Free medical insurance\n• Overtime pay available\n• Work permit processing included',
    status: 'Published', is_urgent: true,
    created_at: '2026-03-22T08:00:00Z', updated_at: '2026-03-22T08:00:00Z'
  },
  {
    id: 3, title: 'Welder (MIG)', company: 'Suhara Foreign Employment Agency',
    location: 'Poland', country: 'Poland', industry: 'Construction & Engineering',
    contract_type: 'Permanent', salary: '7000', currency: 'PLN', vacancies: 38,
    gender: 'Male',
    description: 'Seeking 38 skilled MIG Welders for industrial projects in Poland.\n\n• Perform MIG welding on steel and aluminum\n• Read and interpret technical blueprints\n• Ensure quality of welds meets industry standards',
    requirements: '• Certified MIG welder or equivalent\n• Minimum 3 years welding experience\n• Ability to read technical drawings\n• Valid passport\n• Physical fitness',
    benefits: '• Free accommodation and medical\n• Competitive salary with overtime\n• Work permit arranged\n• Safety equipment provided',
    status: 'Published', is_urgent: false,
    created_at: '2026-03-18T08:00:00Z', updated_at: '2026-03-18T08:00:00Z'
  },
  {
    id: 4, title: 'Waiter - General', company: 'Suhara Foreign Employment Agency',
    location: 'Kuwait', country: 'Kuwait', industry: 'Hospitality & Culinary',
    contract_type: 'Permanent', salary: '100', currency: 'KWD', vacancies: 5,
    gender: 'Male',
    description: 'Hiring Waiters for premium dining establishments in Kuwait.\n\n• Provide exceptional customer service\n• Take orders and serve food and beverages\n• Maintain clean dining areas',
    requirements: '• Minimum 1 year food service experience\n• Good English communication\n• Pleasant personality\n• Valid passport\n• Age: 21-35 years',
    benefits: '• Free food and accommodation\n• Free medical insurance\n• Tips and service charges\n• Annual flight ticket\n• Visa provided',
    status: 'Published', is_urgent: false,
    created_at: '2026-03-15T08:00:00Z', updated_at: '2026-03-15T08:00:00Z'
  },
  {
    id: 5, title: 'Mechanic - Heavy Equipment', company: 'Suhara Foreign Employment Agency',
    location: 'Serbia', country: 'Serbia', industry: 'Construction & Engineering',
    contract_type: 'Permanent', salary: '800', currency: 'USD', vacancies: 12,
    gender: 'Male',
    description: 'Looking for experienced Heavy Equipment Mechanics in Serbia.\n\n• Diagnose and repair heavy construction machinery\n• Perform preventive maintenance\n• Maintain repair logs and order parts',
    requirements: '• Certified mechanic or equivalent\n• 3+ years heavy equipment experience\n• Knowledge of hydraulic and electrical systems\n• Valid passport',
    benefits: '• Free accommodation and medical\n• Competitive USD salary\n• Overtime available\n• Tools and workspace provided\n• Work permit processing included',
    status: 'Published', is_urgent: false,
    created_at: '2026-03-16T08:00:00Z', updated_at: '2026-03-16T08:00:00Z'
  }
];

export function useJobManagement() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      const data = await JobService.fetchAllJobs();
      if (Array.isArray(data)) {
        setJobs(data);
      } else {
        setJobs(DEFAULT_JOBS);
      }
      setError(null);
    } catch (err: unknown) {
      console.error('Failed to load jobs:', err);
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const initTimer = setTimeout(() => {
      if (isMounted) void fetchJobs();
    }, 0);

    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      const channelId = `jobs_changes_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      channel = supabase
        .channel(channelId)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jobs' },
          () => {
            if (isMounted) fetchJobs();
          }
        )
        .subscribe();
    } catch (realtimeErr) {
      console.warn('Realtime subscription error in useJobManagement:', realtimeErr);
    }

    return () => {
      isMounted = false;
      clearTimeout(initTimer);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [fetchJobs]);

  const stats = useMemo(() => ({
    total: jobs.length,
    published: jobs.filter(j => j.status === 'Published').length,
    draft: jobs.filter(j => j.status === 'Draft').length,
    closed: jobs.filter(j => j.status === 'Closed').length,
    totalVacancies: jobs.reduce((sum, j) => sum + (j.vacancies || 0), 0),
    urgent: jobs.filter(j => j.is_urgent).length,
  }), [jobs]);

  const createJob = async (jobData: Partial<Job>) => {
    try {
      const created = await JobService.createJob({
        company: 'Suhara Foreign Employment Agency',
        currency: 'USD',
        vacancies: 1,
        gender: 'Any',
        status: 'Draft',
        is_urgent: false,
        ...jobData
      });
      fetchJobs();
      return created;
    } catch {
      const fallback: Job = {
        id: String(Date.now()),
        title: jobData.title || 'New Vacancy',
        company: 'Suhara Foreign Employment Agency',
        location: jobData.location || '',
        status: 'Draft',
        created_at: new Date().toISOString(),
        ...jobData
      } as Job;
      setJobs(prev => [fallback, ...prev]);
      return fallback;
    }
  };

  const updateJob = async (id: string | number, updates: Partial<Job>) => {
    try {
      const updated = await JobService.updateJob(id, updates);
      fetchJobs();
      return updated;
    } catch {
      setJobs(prev => prev.map(j => String(j.id) === String(id) ? { ...j, ...updates } : j));
      return { id, ...updates } as Job;
    }
  };

  const deleteJob = async (id: string | number) => {
    try {
      await JobService.deleteJob(id);
      fetchJobs();
    } catch {
      setJobs(prev => prev.filter(j => String(j.id) !== String(id)));
    }
  };

  const toggleStatus = async (id: string | number, currentStatus: string) => {
    const nextStatus = currentStatus === 'Published' ? 'Draft' : 'Published';
    await updateJob(id, { status: nextStatus as Job['status'] });
    return nextStatus;
  };

  return {
    jobs,
    loading,
    error,
    stats,
    refreshJobs: fetchJobs,
    createJob,
    updateJob,
    deleteJob,
    toggleStatus,
  };
}
