import { CardSkeleton } from '../ui/Skeleton';
import { Users, UserPlus, CheckCircle2, Clock } from 'lucide-react';

interface AnalyticsBarProps {
  stats: {
    total: number;
    today: number;
    passportPercent: number;
    expCount: number;
    freshCount: number;
    newLeads: number;
  };
  loading?: boolean;
}

export function AnalyticsBar({ stats, loading }: AnalyticsBarProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
      </div>
    );
  }

  const items = [
    { label: 'Total Leads', val: stats.total, sub: 'Lifetime entries', icon: Users },
    { label: 'New Today', val: stats.today, sub: 'Last 24 hours', icon: UserPlus },
    { label: 'Passport Ready', val: `${stats.passportPercent}%`, sub: 'Travel valid', icon: CheckCircle2 },
    { label: 'Pending Review', val: stats.newLeads, sub: 'Action required', icon: Clock },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((s, i) => (
        <div 
          key={i}
          className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors"
        >
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-500">{s.label}</span>
            <s.icon className="w-4 h-4 text-slate-400" />
          </div>
          
          <div className="flex items-baseline justify-between mt-1">
            <h3 className="text-2xl font-semibold tracking-tight text-slate-900">{s.val}</h3>
            <span className="text-[11px] text-slate-400 font-medium">{s.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
