interface StatusFilterProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  counts: Record<string, number>;
}

const FILTER_OPTIONS = [
  { key: 'All', label: 'All' },
  { key: 'Pending', label: 'Pending' },
  { key: 'InProgress', label: 'In Progress' },
  { key: 'Completed', label: 'Completed' },
  { key: 'ClientReady', label: 'Ready for Europe' },
  { key: 'Flagged', label: '⚠️ Flagged' },
  { key: 'Overdue', label: '⏰ Overdue' },
  { key: 'Retest', label: 'Needs Re-test' },
  { key: 'Practice', label: 'Practice' },
];

export function StatusFilter({ activeFilter, onFilterChange, counts }: StatusFilterProps) {
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      {FILTER_OPTIONS.map((opt) => {
        const count = opt.key === 'All'
          ? (counts.All ?? Object.values(counts).reduce((a, b) => a + b, 0))
          : (counts[opt.key] || 0);
        const isActive = activeFilter === opt.key;

        return (
          <button
            key={opt.key}
            onClick={() => onFilterChange(opt.key)}
            className={`
              flex items-center gap-1.5 px-3 h-7.5 transition-all rounded-full text-xs cursor-pointer whitespace-nowrap outline-none focus:outline-none
              ${isActive
                ? 'bg-emerald-600 text-white font-bold shadow-xs border border-emerald-600'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 font-semibold'
              }
            `}
          >
            <span>{opt.label}</span>
            {count > 0 && (
              <span
                className={`
                  text-[10px] font-bold rounded-full px-1.5 py-0.2 min-w-[18px] text-center
                  ${isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'}
                `}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
