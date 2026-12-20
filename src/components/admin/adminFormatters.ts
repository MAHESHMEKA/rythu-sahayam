import type { BadgeTone } from '../ui';
import type {
  AccountStatus,
  JobStatus,
  PublicationStatus,
  TranslationStatus,
  UpdateReviewStatus,
  UserRole,
  VerificationStatus,
} from '../../types';

export function isAdminStaffRole(role: UserRole): boolean {
  return role === 'scheme_editor' || role === 'admin' || role === 'super_admin';
}

export function getJobStatusTone(status?: JobStatus | null): BadgeTone {
  switch (status) {
    case 'succeeded':
      return 'open';
    case 'running':
      return 'info';
    case 'partial':
      return 'warning';
    case 'failed':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getUpdateStatusTone(status: UpdateReviewStatus): BadgeTone {
  switch (status) {
    case 'approved':
      return 'open';
    case 'pending':
      return 'warning';
    case 'needs_verification':
      return 'amber';
    case 'rejected':
      return 'danger';
  }
}

export function getPublicationTone(status: PublicationStatus): BadgeTone {
  switch (status) {
    case 'published':
      return 'open';
    case 'draft':
      return 'warning';
    case 'archived':
      return 'neutral';
  }
}

export function getVerificationTone(status: VerificationStatus): BadgeTone {
  switch (status) {
    case 'verified':
      return 'open';
    case 'pending_review':
      return 'warning';
    case 'unverified':
    case 'outdated':
      return 'danger';
  }
}

export function getTranslationTone(status: TranslationStatus): BadgeTone {
  switch (status) {
    case 'verified':
      return 'open';
    case 'reviewed':
      return 'info';
    case 'awaiting_review':
    case 'draft':
      return 'warning';
  }
}

export function getAccountStatusTone(status: AccountStatus): BadgeTone {
  switch (status) {
    case 'active':
      return 'open';
    case 'suspended':
      return 'danger';
    case 'pending_deletion':
      return 'warning';
  }
}

export function formatUnknownValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return value.trim() ? value : '—';
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function getDaysSince(isoDate?: string | null, referenceMs?: number): number | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate).getTime();
  if (Number.isNaN(parsed)) return null;
  const nowMs = referenceMs ?? Date.now();
  return Math.max(0, Math.floor((nowMs - parsed) / (1000 * 60 * 60 * 24)));
}

export function slugifySchemeName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
