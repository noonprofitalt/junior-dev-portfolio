interface StatusFilterProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  counts: Record<string, number>;
}

const FILTER_OPTIONS = [
  { key: 'All', label: 'All' },
  { key: 'New', label: 'New' },
  { key: 'Shortlisted', label: 'Shortlisted' },
  { key: 'Contacted', label: 'Contacted' },
  { key: 'Interviewed', label: 'Interviewed' },
  { key: 'Pending Docs', label: 'Pending Docs' },
  { key: 'Hired', label: 'Hired' },
  { key: 'Rejected', label: 'Rejected' },
];

export function StatusFilter({ activeFilter, onFilterChange, counts }: StatusFilterProps) {
  return (
    <div className="flex flex-wrap gap-2 items-center">
      {FILTER_OPTIONS.map(opt => {
        const count = opt.key === 'All' 
          ? Object.values(counts).reduce((a, b) => a + b, 0) 
          : (counts[opt.key] || 0);
        const isActive = activeFilter === opt.key;

        return (
          <button
            key={opt.key}
            onClick={() => onFilterChange(opt.key)}
            className={`
              flex items-center gap-2 px-3.5 h-9 transition-all rounded-xl text-xs font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
              ${isActive 
                ? 'bg-[#1d4076] text-white shadow-xs border border-[#1d4076] font-semibold' 
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300'
              }
            `}
          >
            <span>{opt.label}</span>
            {count > 0 && (
              <span className={`
                text-[11px] font-semibold rounded-full px-2 py-0.5 min-w-[20px] text-center
                ${isActive ? 'bg-[#10254c] text-sky-200' : 'bg-slate-100 text-slate-500'}
              `}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
