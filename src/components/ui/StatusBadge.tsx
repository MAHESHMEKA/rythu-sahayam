import type { ReactNode } from 'react';
import type {
  ApplicationStatus,
  GovernmentType,
  TranslationStatus,
  VerificationStatus,
} from '../../types';

export type BadgeTone =
  | 'open'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'amber'
  | 'green';

export interface StatusBadgeProps {
  tone?: BadgeTone;
  applicationStatus?: ApplicationStatus;
  verificationStatus?: VerificationStatus;
  governmentType?: GovernmentType;
  translationStatus?: TranslationStatus;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  open: 'bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]',
  green: 'bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]',
  warning: 'bg-[#FEF3C7] text-[#854D0E] border-[#FDE68A]',
  amber: 'bg-[#FEF3C7] text-[#854D0E] border-[#FDE68A]',
  danger: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  info: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
  neutral: 'bg-[#EFEAE0] text-[#3F4741] border-[#E0D9CA]',
};

function resolveTone({
  tone,
  applicationStatus,
  verificationStatus,
  governmentType,
  translationStatus,
}: Pick<
  StatusBadgeProps,
  | 'tone'
  | 'applicationStatus'
  | 'verificationStatus'
  | 'governmentType'
  | 'translationStatus'
>): BadgeTone {
  if (tone) return tone;

  if (applicationStatus) {
    switch (applicationStatus) {
      case 'applications_open':
      case 'continuous':
        return 'open';
      case 'upcoming':
        return 'info';
      case 'verification_required':
      case 'availability_unknown':
        return 'warning';
      case 'temporarily_suspended':
      case 'applications_closed':
        return 'danger';
    }
  }

  if (verificationStatus) {
    switch (verificationStatus) {
      case 'verified':
        return 'open';
      case 'pending_review':
        return 'warning';
      case 'unverified':
      case 'outdated':
        return 'danger';
    }
  }

  if (translationStatus) {
    switch (translationStatus) {
      case 'verified':
        return 'open';
      case 'reviewed':
        return 'info';
      case 'awaiting_review':
      case 'draft':
        return 'warning';
    }
  }

  if (governmentType) {
    return 'neutral';
  }

  return 'neutral';
}

export function StatusBadge({
  tone,
  applicationStatus,
  verificationStatus,
  governmentType,
  translationStatus,
  children,
  icon,
  className = '',
}: StatusBadgeProps) {
  const resolvedTone = resolveTone({
    tone,
    applicationStatus,
    verificationStatus,
    governmentType,
    translationStatus,
  });

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-tight whitespace-nowrap',
        TONE_CLASSES[resolvedTone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon && <span className="shrink-0 inline-flex">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
