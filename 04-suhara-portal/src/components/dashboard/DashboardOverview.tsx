import { useMemo, useState, useEffect } from 'react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import type { LeadSubmission, Job } from '../../lib/supabase';
import type { EmployerInquiry } from '../../hooks/useEmployerInquiries';
import { JobService } from '../../services/api';
import { TrendingUp, TrendingDown, Users, Briefcase, Calendar, Building2, CheckCircle2 } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

export interface DashboardStats {
  total: number;
  today: number;
  passportPercent: number;
  expCount: number;
  freshCount: number;
  newLeads: number;
}

export function DashboardOverview({ leads, stats }: { leads: LeadSubmission[], stats: DashboardStats }) {
  const [activeJobsCount, setActiveJobsCount] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('Suhara_jobs') || localStorage.getItem('GlobalWorkforce_jobs');
      if (stored) {
        const jobs: Job[] = JSON.parse(stored);
        return jobs.filter(j => j.status === 'Published').length;
      }
    } catch {
      // ignore storage error
    }
    return 0;
  });

  useEffect(() => {
    let isMounted = true;
    JobService.fetchPublishedJobs()
      .then(jobs => {
        if (isMounted && jobs && jobs.length > 0) {
          setActiveJobsCount(jobs.length);
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const weekDelta = useMemo(() => {
    const now = new Date();
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    const twoWeeks = 14 * 24 * 60 * 60 * 1000;
    const thisWeek = leads.filter(l => (now.getTime() - new Date(l.created_at).getTime()) < oneWeek).length;
    const lastWeek = leads.filter(l => {
      const diff = now.getTime() - new Date(l.created_at).getTime();
      return diff >= oneWeek && diff < twoWeeks;
    }).length;
    if (lastWeek === 0) return thisWeek > 0 ? 100 : 0;
    return Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
  }, [leads]);

  const upcomingInterviews = useMemo(() => {
    const now = new Date();
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    return leads.filter(l => {
      if (!l.interview_date || l.interview_status !== 'Scheduled') return false;
      const d = new Date(l.interview_date);
      return d.getTime() > now.getTime() && (d.getTime() - now.getTime()) < sevenDays;
    }).length;
  }, [leads]);

  const newB2BCount = useMemo(() => {
    try {
      const stored = localStorage.getItem('Suhara_employers') || localStorage.getItem('suhara_employers') || localStorage.getItem('GlobalWorkforce_employers');
      if (stored) {
        const emps: EmployerInquiry[] = JSON.parse(stored);
        return emps.filter(e => e.status === 'New').length;
      }
    } catch {
      // ignore storage error
    }
    return 0;
  }, []);

  // Line Chart Data - refined desaturated slate tone
  const lineChartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    
    const labels = [];
    for (let i = 5; i >= 0; i--) {
      let m = currentMonth - i;
      if (m < 0) m += 12;
      labels.push(months[m]);
    }

    const data = [0, 0, 0, 0, 0, 0];
    
    leads.forEach(l => {
      const date = new Date(l.created_at);
      const m = date.getMonth();
      const diff = currentMonth >= m ? currentMonth - m : currentMonth + 12 - m;
      if (diff >= 0 && diff <= 5) {
        data[5 - diff]++;
      }
    });

    return {
      labels,
      datasets: [{
        label: 'Applications',
        data,
        borderColor: '#1d4076', // rich navy
        backgroundColor: 'rgba(29, 64, 118, 0.08)',
        borderWidth: 2,
        tension: 0.35,
        fill: true,
        pointBackgroundColor: '#1d4076',
        pointRadius: 3.5,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 1.5,
        pointHoverRadius: 5,
      }]
    };
  }, [leads]);

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { 
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0e2246',
        titleFont: { size: 11, family: 'Inter, sans-serif' },
        bodyFont: { size: 11, family: 'Inter, sans-serif' },
        padding: 8,
        cornerRadius: 6,
      }
    },
    scales: {
      y: { 
        beginAtZero: true, 
        grid: { color: 'rgba(0,0,0,0.04)', drawBorder: false },
        ticks: { precision: 0, font: { size: 10 }, color: '#94a3b8' }
      },
      x: { 
        grid: { display: false },
        ticks: { font: { size: 10 }, color: '#94a3b8' }
      }
    }
  };

  // Category Distribution Data - lively minimal palette
  const industryStats = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach(l => {
      const cat = l.job_category || 'General';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [leads]);

  const industryLabels = Object.keys(industryStats);
  const industryData = Object.values(industryStats);

  const doughnutData = {
    labels: industryLabels.length > 0 ? industryLabels : ['Empty'],
    datasets: [{
      data: industryData.length > 0 ? industryData : [1],
      backgroundColor: ['#1d4076', '#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '76%',
    plugins: {
      legend: { 
        position: 'bottom' as const, 
        labels: { 
          padding: 10, 
          font: { size: 10, family: 'Inter, sans-serif' }, 
          usePointStyle: true, 
          boxWidth: 6, 
          color: '#64748b' 
        } 
      }
    }
  };

  const STAT_CARDS = [
    { label: 'Total Leads', value: stats.total, sub: weekDelta >= 0 ? `+${weekDelta}%` : `${weekDelta}%`, trend: weekDelta >= 0, icon: Users },
    { label: 'New Today', value: stats.today, sub: 'last 24h', icon: Calendar },
    { label: 'Passport Ready', value: `${stats.passportPercent}%`, sub: 'verified', icon: CheckCircle2 },
    { label: 'Active Jobs', value: activeJobsCount, sub: 'open roles', icon: Briefcase },
    { label: 'Interviews', value: upcomingInterviews, sub: 'next 7 days', icon: Calendar },
    { label: 'B2B Inquiries', value: newB2BCount, sub: 'pending', icon: Building2 },
  ];

  return (
    <div className="space-y-6 fade-in max-w-7xl">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Dashboard Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">Real-time candidate applications and recruitment metrics</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
        {STAT_CARDS.map((card, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start mb-2 sm:mb-3">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">{card.label}</span>
              <card.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            
            <div>
              <div className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">{card.value}</div>
              <div className="flex items-center gap-1 mt-1 text-[10px] sm:text-[11px] text-slate-400 font-medium">
                {card.trend !== undefined && (
                  card.trend 
                    ? <TrendingUp className="w-3 h-3 text-emerald-600 shrink-0" /> 
                    : <TrendingDown className="w-3 h-3 text-slate-400 shrink-0" />
                )}
                <span className="truncate">{card.sub}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-semibold text-slate-900">Application Velocity</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Monthly candidate volume trend</p>
            </div>
            <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">6 Months</span>
          </div>
          <div className="h-[200px] sm:h-[220px] w-full min-w-0">
            <Line data={lineChartData} options={lineOptions} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-semibold text-slate-900">Category Distribution</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Lead interest breakdown</p>
            </div>
          </div>
          <div className="h-[200px] sm:h-[220px] w-full flex items-center justify-center min-w-0">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs min-w-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xs font-semibold text-slate-900">Recent Applications</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Latest candidate submissions</p>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {leads.slice(0, 6).map((l) => {
            const now = new Date();
            const created = new Date(l.created_at);
            const diffMs = now.getTime() - created.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const diffHrs = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);
            const relativeTime = diffMins < 60 
              ? `${diffMins}m ago` 
              : diffHrs < 24 
                ? `${diffHrs}h ago` 
                : `${diffDays}d ago`;

            return (
              <div key={l.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-semibold shrink-0 border border-slate-200">
                    {(l.first_name || 'U')[0]}{(l.last_name || '')[0]}
                  </div>
                  <div className="min-w-0 flex-1 text-xs truncate">
                    <span className="font-medium text-slate-900 mr-1.5">{l.first_name} {l.last_name}</span>
                    <span className="text-slate-400 hidden xs:inline">applied for </span>
                    <span className="text-slate-600 font-medium">{l.job_category || 'General'}</span>
                  </div>
                </div>
                <span className="text-[10px] sm:text-[11px] text-slate-400 shrink-0 font-mono">{relativeTime}</span>
              </div>
            );
          })}
          {leads.length === 0 && <p className="text-xs text-slate-400 text-center py-6">No recent candidate applications.</p>}
        </div>
      </div>
    </div>
  );
}
