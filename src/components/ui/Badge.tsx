import React from 'react';

type BadgeVariant = 'code' | 'green' | 'amber' | 'gray' | 'blue' | 'red';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  code: 'bg-gray-100 dark:bg-frontier-navy-mid text-frontier-green dark:text-frontier-green-light font-mono border border-frontier-green/30',
  green: 'bg-frontier-green/20 text-frontier-green dark:text-frontier-green-light border border-frontier-green/40',
  amber: 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40',
  gray: 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/50 border border-gray-200 dark:border-white/20',
  blue: 'bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-500/40',
  red: 'bg-red-500/20 text-red-600 dark:text-red-300 border border-red-500/40',
};

export function Badge({ children, variant = 'gray', className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium leading-none',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
