// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Administration, Audit & Sync Types
// =============================================================================

import type { AccountStatus, UserProfile, UserRole } from './auth';

export type JobStatus = 'running' | 'succeeded' | 'partial' | 'failed';

export interface AdminDashboardStats {
  totalPublishedSchemes: number;
  totalDraftSchemes: number;
  totalArchivedSchemes: number;
  pendingUpdateCount: number;
  unverifiedTranslationsCount: number;
  activeSourcesCount: number;
  failingSourcesCount: number;
  registeredFarmersCount: number;
  lastSyncJobAt?: string | null;
  lastSyncStatus?: JobStatus | null;
}

export interface AdminActivityLog {
  id: string;
  actor_user_id?: string | null;
  actor_role: UserRole;
  action_type: string;
  target_table: string;
  target_id?: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SystemJobLog {
  id: string;
  job_name: string;
  triggered_by?: string | null;
  status: JobStatus;
  started_at: string;
  finished_at?: string | null;
  records_checked: number;
  updates_detected: number;
  error_message?: string | null;
  details: Record<string, unknown>;
}

export interface DatabaseHealthSummary {
  mode: 'demo' | 'production';
  isSupabaseConfigured: boolean;
  isReachable: boolean;
  latencyMs?: number | null;
  checkedAt: string;
  publishedSchemeCount: number;
  activeSourceCount: number;
  message: string;
}

export interface TerminologyGlossaryEntry {
  id: string;
  term_key: string;
  term_en: string;
  term_te: string;
  term_hi: string;
  context_note?: string | null;
  category: string;
  is_verified: boolean;
}

export interface AdminUserSummary {
  profile: UserProfile;
  role: UserRole;
  account_status: AccountStatus;
}
