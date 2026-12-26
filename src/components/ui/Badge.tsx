import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'cobalt' | 'emerald' | 'rose' | 'amber' | 'sky';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-[#f0f2f6] text-[#374151]',
  cobalt: 'bg-[#eef2ff] text-[#1e40af]',
  emerald: 'bg-[#ecfdf5] text-[#047857]',
  rose: 'bg-[#fff1f2] text-[#be123c]',
  amber: 'bg-[#fffbeb] text-[#b45309]',
  sky: 'bg-[#f0f9ff] text-[#0369a1]',
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
