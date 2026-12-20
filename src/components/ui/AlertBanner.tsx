import type { ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';

export type AlertVariant =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'emergency';

export interface AlertBannerProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  action?: ReactNode;
  className?: string;
}

const ALERT_STYLES: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    container: 'bg-[#E0F2FE] border-[#7DD3FC] text-[#0C4A6E]',
    iconColor: 'text-[#0369A1]',
    Icon: Info,
  },
  success: {
    container: 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]',
    iconColor: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-[#FEF3C7] border-[#FCD34D] text-[#78350F]',
    iconColor: 'text-[#B45309]',
    Icon: AlertTriangle,
  },
  error: {
    container: 'bg-[#FEE2E2] border-[#FCA5A5] text-[#7F1D1D]',
    iconColor: 'text-[#B91C1C]',
    Icon: XCircle,
  },
  emergency: {
    container: 'bg-[#FCEFB4] border-[#E6C775] text-[#5C2D04]',
    iconColor: 'text-[#9A4D06]',
    Icon: AlertTriangle,
  },
};

export function AlertBanner({
  variant = 'info',
  title,
  children,
  onDismiss,
  action,
  className = '',
}: AlertBannerProps) {
  const { container, iconColor, Icon } = ALERT_STYLES[variant];
  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={[
        'rounded-[12px] border px-4 py-3.5 flex items-start gap-3',
        container,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon
        className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`}
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0 text-sm leading-relaxed">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <div>{children}</div>
        {action && <div className="mt-2.5">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="min-h-[44px] min-w-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
