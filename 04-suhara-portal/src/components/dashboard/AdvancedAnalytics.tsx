import { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  type TooltipItem,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import type { LeadSubmission, Job } from '../../lib/supabase';
import { useJobManagement } from '../../hooks/useJobManagement';
import { 
  Users, Briefcase, TrendingUp, Calendar,
  Truck, HeartPulse, Wrench, UtensilsCrossed, ShieldCheck, Factory,
  ArrowDownRight, ArrowUpRight, CheckCircle2, BarChart3, Table as TableIcon, Layers,
  ArrowRightLeft
} from 'lucide-react';
import { Badge } from '../ui/Badge';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

interface AnalyticsProps {
  leads: LeadSubmission[];
  jobs?: Job[];
}

const STATUS_COLORS: Record<string, string> = {
  'New': '#0284c7',        // Sky Blue
  'Contacted': '#1d4076',  // Rich Navy
  'Shortlisted': '#8b5cf6',// Purple / Indigo
  'Interviewed': '#f59e0b',// Warm Amber
  'Pending Docs': '#ec4899', // Pink / Rose
  'Hired': '#10b981',      // Emerald Green
  'Rejected': '#ef4444',   // Red
};

function normalizeSector(rawCategory?: string | null): string {
  if (!rawCategory || !rawCategory.trim()) return 'General Labor & Factory';
  const s = rawCategory.toLowerCase();
  if (s.includes('care') || s.includes('nurs') || s.includes('health') || s.includes('elder') || s.includes('medic')) {
    return 'Healthcare & Caregiving';
  }
  if (s.includes('driv') || s.includes('bike') || s.includes('rider') || s.includes('forklift') || s.includes('operator') || s.includes('logist') || s.includes('heavy vehicle')) {
    return 'Logistics & Driving';
  }
  if (s.includes('construct') || s.includes('mason') || s.includes('weld') || s.includes('paint') || s.includes('technician') || s.includes('hvac') || s.includes('mechanic') || s.includes('electr') || s.includes('engineer') || s.includes('carpenter') || s.includes('plumb')) {
    return 'Construction & Engineering';
  }
  if (s.includes('hotel') || s.includes('chef') || s.includes('cook') || s.includes('waiter') || s.includes('hospit') || s.includes('culinary') || s.includes('steward') || s.includes('dining')) {
    return 'Hospitality & Culinary';
  }
  if (s.includes('secur') || s.includes('guard')) {
    return 'Security';
  }
  if (s.includes('it ') || s.includes('tech') || s.includes('software') || s.includes('comput')) {
    return 'IT & Technology';
  }
  if (s.includes('agri') || s.includes('farm')) {
    return 'Agriculture';
  }
  return 'General Labor & Factory';
}

const SECTOR_CONFIG = [
  { sector: 'General Labor & Factory', shortName: 'Factory & Labor', sub: 'Production, Packing & Warehouse', icon: Factory },
  { sector: 'Logistics & Driving', shortName: 'Logistics & Driving', sub: 'Heavy Drivers, Delivery & Forklift', icon: Truck },
  { sector: 'Healthcare & Caregiving', shortName: 'Healthcare & Care', sub: 'Caregivers, Nurses & Assistants', icon: HeartPulse },
  { sector: 'Construction & Engineering', shortName: 'Construction & Welder', sub: 'MIG Welders, Mechanics & Techs', icon: Wrench },
  { sector: 'Hospitality & Culinary', shortName: 'Hospitality & Dining', sub: 'Waiters, Chefs & Hotel Staff', icon: UtensilsCrossed },
  { sector: 'Security', shortName: 'Security & Watch', sub: 'Commercial Security & Guarding', icon: ShieldCheck },
];

export function AdvancedAnalytics({ leads, jobs: propJobs }: AnalyticsProps) {
  const fallbackJobHook = useJobManagement();
  const jobs = propJobs && propJobs.length > 0 ? propJobs : fallbackJobHook.jobs;
  const [viewMode, setViewMode] = useState<'both' | 'chart' | 'table'>('both');

  const totalCandidates = leads.length;
  const activeJobs = jobs.filter(j => j.status === 'Published').length;
  const placementRate = totalCandidates > 0
    ? Math.round((leads.filter(l => l.status === 'Hired').length / totalCandidates) * 100)
    : 0;

  const trendData = useMemo(() => {
    const dates = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const counts = dates.map(date =>
      leads.filter(l => (l.created_at || '').startsWith(date)).length
    );

    return {
      labels: dates.map(d => new Date(d).toLocaleDateString('en-US', { weekday: 'short' })),
      datasets: [
        {
          fill: true,
          label: 'New Candidates',
          data: counts,
          borderColor: '#1d4076', // rich navy
          backgroundColor: 'rgba(29, 64, 118, 0.08)',
          tension: 0.35,
          borderWidth: 2,
          pointBackgroundColor: '#1d4076',
          pointRadius: 3.5,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
          pointHoverRadius: 5,
        },
      ],
    };
  }, [leads]);

  const statusData = useMemo(() => {
    const statusCounts = leads.reduce((acc, l) => {
      const s = l.status || 'New';
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const labels = Object.keys(statusCounts);
    const bgColors = labels.map(lbl => STATUS_COLORS[lbl] || '#64748b');

    return {
      labels,
      datasets: [
        {
          data: Object.values(statusCounts),
          backgroundColor: bgColors,
          borderWidth: 0,
          hoverOffset: 4
        },
      ],
    };
  }, [leads]);

  const sectorMetrics = useMemo(() => {
    return SECTOR_CONFIG.map(cfg => {
      const candidates = leads.filter(l => normalizeSector(l.job_category) === cfg.sector).length;
      const vacancies = jobs
        .filter(j => (j.status === 'Published' || j.status === 'Open') && normalizeSector(j.industry || j.title) === cfg.sector)
        .reduce((sum, j) => sum + (j.vacancies || 1), 0);
      
      const netGap = candidates - vacancies;
      const fulfillmentRate = vacancies > 0 
        ? Math.min(100, Math.round((candidates / vacancies) * 100)) 
        : (candidates > 0 ? 100 : 0);

      let status: 'High Demand' | 'Surplus' | 'Balanced' = 'Balanced';
      if (vacancies > candidates) status = 'High Demand';
      else if (candidates > vacancies) status = 'Surplus';

      return {
        sector: cfg.sector,
        shortName: cfg.shortName,
        sub: cfg.sub,
        candidates,
        vacancies,
        netGap,
        fulfillmentRate,
        status,
        icon: cfg.icon
      };
    });
  }, [leads, jobs]);

  const industryData = useMemo(() => {
    return {
      labels: sectorMetrics.map(m => m.shortName),
      datasets: [
        {
          label: 'Candidates Available',
          data: sectorMetrics.map(m => m.candidates),
          backgroundColor: '#1d4076', // rich navy
          borderRadius: 4,
          maxBarThickness: 32,
        },
        {
          label: 'Vacancies Quota',
          data: sectorMetrics.map(m => m.vacancies),
          backgroundColor: '#0284c7', // vibrant sky blue
          borderRadius: 4,
          maxBarThickness: 32,
        },
      ],
    };
  }, [sectorMetrics]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { 
        position: 'bottom' as const, 
        labels: { 
          boxWidth: 8, 
          usePointStyle: true, 
          font: { size: 10, family: 'Inter, sans-serif' }, 
          color: '#64748b',
          padding: 12
        } 
      },
      tooltip: {
        backgroundColor: '#0e2246',
        titleFont: { size: 11, family: 'Inter, sans-serif' },
        bodyFont: { size: 11, family: 'Inter, sans-serif' },
        padding: 8,
        cornerRadius: 6,
      }
    },
  };

  const barOptions = {
    ...chartOptions,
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

  const supplyDemandBarOptions = {
    ...chartOptions,
    categoryPercentage: 0.65,
    barPercentage: 0.85,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      ...chartOptions.plugins,
      tooltip: {
        backgroundColor: '#0e2246',
        titleFont: { size: 11, weight: 'bold' as const, family: 'Inter, sans-serif' },
        bodyFont: { size: 11, family: 'Inter, sans-serif' },
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          afterBody: (items: TooltipItem<'bar'>[]) => {
            const idx = items[0]?.dataIndex;
            if (idx === undefined) return '';
            const m = sectorMetrics[idx];
            if (!m) return '';
            const gapText = m.netGap > 0 
              ? `Surplus: +${m.netGap} candidate(s)` 
              : m.netGap < 0 
              ? `Demand Deficit: ${Math.abs(m.netGap)} vacancy quota needed`
              : 'Supply & Demand Balanced';
            return `\n${gapText} (${m.fulfillmentRate}% fulfilled)`;
          }
        }
      }
    },
    scales: {
      y: { 
        beginAtZero: true, 
        grid: { color: 'rgba(0,0,0,0.04)', drawBorder: false }, 
        ticks: { 
          precision: 0,
          font: { size: 10 }, 
          color: '#94a3b8' 
        } 
      },
      x: { 
        grid: { display: false }, 
        ticks: { 
          font: { size: 11, weight: 500 }, 
          color: '#475569',
          maxRotation: 20,
          minRotation: 0,
          autoSkip: false
        } 
      }
    }
  };

  const STATS = [
    { icon: Users, label: 'Total Candidates', value: totalCandidates, sub: 'registered in system' },
    { icon: Briefcase, label: 'Active Jobs', value: activeJobs, sub: 'currently published' },
    { icon: TrendingUp, label: 'Placement Rate', value: `${placementRate}%`, sub: 'hired candidates' },
    { icon: Calendar, label: 'Registrations', value: trendData.datasets[0].data.reduce((a, b) => a + b, 0), sub: 'last 7 days' },
  ];

  return (
    <div className="space-y-6 fade-in max-w-7xl">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Advanced Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">Recruitment pipeline performance and industry demand metrics</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STATS.map(stat => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-medium text-slate-500 truncate">{stat.label}</span>
              <stat.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div>
              <div className="text-2xl font-semibold tracking-tight text-slate-900">{stat.value}</div>
              <div className="text-[11px] text-slate-400 font-medium mt-1">{stat.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs lg:col-span-2 flex flex-col">
          <div className="mb-4">
            <h2 className="text-xs font-semibold text-slate-900">Registration Trend</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Daily candidate registrations over last 7 days</p>
          </div>
          <div className="h-[220px] w-full">
            <Line options={barOptions} data={trendData} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col">
          <div className="mb-4">
            <h2 className="text-xs font-semibold text-slate-900">Pipeline Status</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Candidate distribution by stage</p>
          </div>
          <div className="h-[220px] w-full flex items-center justify-center relative">
            {leads.length > 0 ? (
              <Doughnut options={{ ...chartOptions, cutout: '76%' }} data={statusData} />
            ) : (
              <div className="text-xs text-slate-400">No data</div>
            )}
            {leads.length > 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-[-18px]">
                <div className="text-2xl font-semibold tracking-tight text-slate-900">{totalCandidates}</div>
                <div className="text-[10px] font-medium text-slate-400">Total Leads</div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs lg:col-span-3 flex flex-col space-y-4">
          {/* Card Header with View Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Supply vs Demand</h2>
                <Badge variant="slate" size="xs">Live Quota Alignment</Badge>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Sector-by-sector candidate supply vs active agency recruitment demand</p>
            </div>

            {/* View Mode Toggle */}
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('both')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'both' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <span>Both</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('chart')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'chart' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-slate-500" />
                <span>Chart</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>Table</span>
              </button>
            </div>
          </div>

          {/* Chart View with Mobile Smooth Scrolling */}
          {(viewMode === 'both' || viewMode === 'chart') && (
            <div className="w-full">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 md:hidden px-0.5">
                <span className="flex items-center gap-1">
                  <ArrowRightLeft className="w-3 h-3 text-slate-400" /> Swipe horizontally to inspect
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded-md border border-slate-200/60">
                  6 Sectors
                </span>
              </div>
              <div className="overflow-x-auto pb-2 -mx-1 px-1 custom-scrollbar">
                <div className="h-[270px] sm:h-[280px] min-w-[540px] md:min-w-0 w-full pt-1">
                  <Bar options={supplyDemandBarOptions} data={industryData} />
                </div>
              </div>
            </div>
          )}

          {/* Synchronized Breakdown: Mobile Cards (<md) & Desktop Table (>=md) */}
          {(viewMode === 'both' || viewMode === 'table') && (
            <div className="mt-2">
              {/* Mobile View: High-density interactive cards */}
              <div className="block md:hidden space-y-2.5">
                {sectorMetrics.map((m) => {
                  const Icon = m.icon;
                  return (
                    <div 
                      key={m.sector} 
                      className="bg-slate-50/70 border border-slate-200/90 rounded-xl p-3 space-y-2.5 shadow-2xs hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-xs text-slate-900 truncate">{m.sector}</div>
                            <div className="text-[10px] text-slate-400 truncate">{m.sub}</div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {m.status === 'High Demand' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-[10px]">
                              <ArrowDownRight className="w-3 h-3 text-amber-600" /> {Math.abs(m.netGap)} Deficit
                            </span>
                          ) : m.status === 'Surplus' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full text-[10px]">
                              <ArrowUpRight className="w-3 h-3 text-blue-600" /> +{m.netGap} Surplus
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px]">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Balanced
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-white border border-slate-200/80 rounded-lg p-2 flex flex-col justify-between">
                          <span className="text-[10px] font-medium text-slate-400">Available Supply</span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span className="text-sm font-bold text-[#1d4076]">{m.candidates}</span>
                            <span className="text-[10px] text-slate-500">Candidates</span>
                          </div>
                        </div>

                        <div className="bg-white border border-slate-200/80 rounded-lg p-2 flex flex-col justify-between">
                          <span className="text-[10px] font-medium text-slate-400">Approved Quota</span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span className="text-sm font-bold text-sky-700">{m.vacancies}</span>
                            <span className="text-[10px] text-slate-500">Vacancies</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 font-medium">Quota Fulfillment</span>
                          <span className="font-semibold text-slate-800">{m.fulfillmentRate}%</span>
                        </div>
                        <div className="w-full bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              m.fulfillmentRate >= 100 
                                ? 'bg-emerald-500' 
                                : m.fulfillmentRate >= 50 
                                ? 'bg-blue-600' 
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, m.fulfillmentRate)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop View: Full 5-Column Grid Table */}
              <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="py-2.5 px-3.5">Industry Sector / Trade</th>
                      <th className="py-2.5 px-3.5 text-center">Candidate Supply</th>
                      <th className="py-2.5 px-3.5 text-center">Approved Vacancies</th>
                      <th className="py-2.5 px-3.5 text-center">Market Balance</th>
                      <th className="py-2.5 px-3.5 text-right">Quota Fulfillment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {sectorMetrics.map((m) => {
                      const Icon = m.icon;
                      return (
                        <tr key={m.sector} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900">{m.sector}</div>
                                <div className="text-[10px] text-slate-400">{m.sub}</div>
                              </div>
                            </div>
                          </td>

                          <td className="py-2.5 px-3.5 text-center">
                            <span className="inline-flex items-center justify-center font-semibold text-[#1d4076] bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full text-xs">
                              {m.candidates} Candidates
                            </span>
                          </td>

                          <td className="py-2.5 px-3.5 text-center">
                            <span className="inline-flex items-center justify-center font-semibold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full text-xs">
                              {m.vacancies} Vacancies
                            </span>
                          </td>

                          <td className="py-2.5 px-3.5 text-center">
                            {m.status === 'High Demand' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs">
                                <ArrowDownRight className="w-3 h-3 text-amber-600" /> {Math.abs(m.netGap)} Deficit
                              </span>
                            ) : m.status === 'Surplus' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs">
                                <ArrowUpRight className="w-3 h-3 text-blue-600" /> +{m.netGap} Surplus
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Balanced
                              </span>
                            )}
                          </td>

                          <td className="py-2.5 px-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <span className="font-semibold text-slate-700 text-xs">{m.fulfillmentRate}%</span>
                              <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    m.fulfillmentRate >= 100 
                                      ? 'bg-emerald-500' 
                                      : m.fulfillmentRate >= 50 
                                      ? 'bg-blue-600' 
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${Math.min(100, m.fulfillmentRate)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
