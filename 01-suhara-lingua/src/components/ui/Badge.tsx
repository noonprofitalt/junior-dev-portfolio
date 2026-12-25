import type { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'blue' | 'emerald' | 'orange' | 'red' | 'zinc' | 'indigo' | 'slate' | 'navy';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export function Badge({ children, variant = 'slate', size = 'xs', className = '' }: BadgeProps) {
  const variants = {
    blue: 'bg-blue-50/80 text-blue-700 border-blue-200/60',
    emerald: 'bg-emerald-50/80 text-emerald-700 border-emerald-200/60',
    orange: 'bg-amber-50/80 text-amber-700 border-amber-200/60',
    red: 'bg-rose-50/80 text-rose-700 border-rose-200/60',
    zinc: 'bg-slate-100 text-slate-700 border-slate-200/60',
    indigo: 'bg-indigo-50/80 text-indigo-700 border-indigo-200/60',
    slate: 'bg-slate-100 text-slate-700 border-slate-200/60',
    navy: 'bg-[#0b1120] text-slate-200 border-slate-800',
  };

  const sizes = {
    xs: 'px-2 py-0.5 text-[10px]',
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-1 text-xs',
  };

  return (
    <span 
      className={`${variants[variant] || variants.slate} ${sizes[size]} ${className} font-medium rounded-md border leading-none inline-flex items-center justify-center`}
    >
      {children}
    </span>
  );
}
