import { motion } from 'motion/react';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  rounded?: string;
}

export function Skeleton({ className = '', width, height, rounded = 'rounded-2xl' }: SkeletonProps) {
  return (
    <motion.div
      initial={{ opacity: 0.4 }}
      animate={{ opacity: [0.4, 0.7, 0.4] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      className={`bg-gradient-to-r from-slate-100 via-slate-200/50 to-slate-100 bg-[length:200%_100%] ${rounded} ${className}`}
      style={{ width, height, animationName: 'shimmer' }}
    />
  );
}

export function TableRowSkeleton() {
  return (
    <div className="flex items-center gap-5 py-5 px-6 border-b border-slate-50 bg-white">
      <Skeleton width={20} height={20} rounded="rounded-lg" />
      <div className="flex-1 flex items-center gap-4">
        <Skeleton width={48} height={48} rounded="rounded-2xl" />
        <div className="flex-1 space-y-3">
          <Skeleton width="45%" height={14} rounded="rounded-xl" />
          <Skeleton width="25%" height={10} rounded="rounded-lg" />
        </div>
      </div>
      <Skeleton width={90} height={24} rounded="rounded-full" />
      <Skeleton width={110} height={20} rounded="rounded-xl" />
      <Skeleton width={36} height={36} rounded="rounded-xl" />
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white p-7 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-5">
      <Skeleton width={56} height={56} rounded="rounded-2xl" />
      <div className="flex-1 space-y-3">
        <Skeleton width="25%" height={10} rounded="rounded-full" />
        <Skeleton width="55%" height={20} rounded="rounded-xl" />
        <Skeleton width="35%" height={10} rounded="rounded-full" />
      </div>
    </div>
  );
}
