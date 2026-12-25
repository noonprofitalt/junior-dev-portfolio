import { Badge } from '../../ui/Badge';
import type { ReactNode } from 'react';

interface DetailItemProps {
  label: string;
  value: ReactNode | undefined | null;
  type?: 'text' | 'badge';
  variant?: 'blue' | 'emerald' | 'orange' | 'red' | 'slate' | 'indigo';
  icon?: ReactNode;
}

interface LegacyDetailItemProps extends DetailItemProps {
  isBadge?: boolean;
  badgeVariant?: 'blue' | 'emerald' | 'orange' | 'red' | 'slate' | 'indigo';
}

export function DetailItem({ label, value, type = 'text', variant = 'slate', icon, isBadge, badgeVariant }: LegacyDetailItemProps) {
  const actualType = isBadge ? 'badge' : type;
  const actualVariant = badgeVariant || variant;

  return (
    <div className="flex flex-col gap-1 min-w-0 flex-1 overflow-hidden">
      <div className="flex items-center gap-1.5 min-w-0">
        {icon && <div className="text-slate-400 shrink-0">{icon}</div>}
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-none truncate">{label}</p>
      </div>
      {actualType === 'badge' ? (
        <div className="flex min-w-0">
          <Badge variant={actualVariant === 'blue' ? 'slate' : actualVariant} className="px-2 py-0.5 text-[10px] font-medium truncate">
            {value || 'N/A'}
          </Badge>
        </div>
      ) : (
        <div className="text-xs sm:text-sm font-medium text-slate-900 break-words break-all min-w-0 leading-relaxed">
          {value || <span className="text-slate-400 font-normal">Not provided</span>}
        </div>
      )}
    </div>
  );
}
