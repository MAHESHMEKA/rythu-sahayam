import type { ReactNode } from 'react';
import { Card } from '../ui';

export type StatCardTone = 'green' | 'amber' | 'danger' | 'info' | 'neutral';

export interface AdminStatCardProps {
  label: string;
  value: string | number;
  helperText?: string;
  icon?: ReactNode;
  tone?: StatCardTone;
  className?: string;
}

const ICON_TONE_CLASSES: Record<StatCardTone, string> = {
  green: 'bg-[#EEFBF3] text-[#0E4D24]',
  amber: 'bg-[#FEF3C7] text-[#854D0E]',
  danger: 'bg-[#FEE2E2] text-[#991B1B]',
  info: 'bg-[#E0F2FE] text-[#075985]',
  neutral: 'bg-[#EFEAE0] text-[#3F4741]',
};

export function AdminStatCard({
  label,
  value,
  helperText,
  icon,
  tone = 'green',
  className = '',
}: AdminStatCardProps) {
  return (
    <Card padding="md" className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#59645C]">
          {label}
        </p>
        <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
          {value}
        </p>
        {helperText && (
          <p className="mt-1 text-xs text-[#434E46] truncate">{helperText}</p>
        )}
      </div>
      {icon && (
        <div
          className={`h-10 w-10 rounded-[10px] shrink-0 flex items-center justify-center ${ICON_TONE_CLASSES[tone]}`}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
    </Card>
  );
}
