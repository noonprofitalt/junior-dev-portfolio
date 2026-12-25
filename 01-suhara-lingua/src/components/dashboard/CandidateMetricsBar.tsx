import React from 'react';
import { Users, CheckCircle2, Award, Clock } from 'lucide-react';
import { CardSkeleton } from '../ui/Skeleton';

interface CandidateMetricsProps {
  metrics: {
    total: number;
    completed: number;
    clientReady: number;
    pending: number;
    overdue: number;
  };
  loading?: boolean;
}

export function CandidateMetricsBar({ metrics, loading }: CandidateMetricsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
      </div>
    );
  }

  const completionPct = metrics.total > 0 ? Math.round((metrics.completed / metrics.total) * 100) : 0;
  const readyPct = metrics.completed > 0 ? Math.round((metrics.clientReady / metrics.completed) * 100) : 0;

  const items = [
    {
      label: 'Total Candidates',
      val: metrics.total,
      sub: 'In system',
      icon: Users,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-50 border border-blue-200/80',
    },
    {
      label: 'Tests Completed',
      val: metrics.completed,
      sub: `${completionPct}% completed`,
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50 border border-emerald-200/80',
    },
    {
      label: 'Ready for Europe',
      val: metrics.clientReady,
      sub: `${readyPct}% of completed`,
      icon: Award,
      iconColor: 'text-purple-600',
      bgColor: 'bg-purple-50 border border-purple-200/80',
    },
    {
      label: 'Waiting for Test',
      val: metrics.pending,
      sub: metrics.overdue > 0 ? `${metrics.overdue} overdue (>24h)` : 'Link sent',
      icon: Clock,
      iconColor: metrics.overdue > 0 ? 'text-rose-600' : 'text-slate-500',
      bgColor: metrics.overdue > 0 ? 'bg-rose-50 border border-rose-200/80' : 'bg-slate-50 border border-slate-200',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {items.map((item, i) => (
        <div
          key={i}
          className="duo-card p-3 bg-white flex flex-col justify-between hover:border-slate-300 transition-all"
        >
          <div className="flex justify-between items-center mb-1">
            <span className="text-[11px] font-semibold text-slate-500">{item.label}</span>
            <div className={`w-7 h-7 rounded-lg ${item.bgColor} flex items-center justify-center shrink-0`}>
              <item.icon className={`w-3.5 h-3.5 ${item.iconColor}`} />
            </div>
          </div>

          <div className="flex items-baseline justify-between mt-1">
            <h3 className="text-xl font-bold tracking-tight text-slate-800">{item.val}</h3>
            <span className="text-[11px] text-slate-400 font-medium">{item.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
