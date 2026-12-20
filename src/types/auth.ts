// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Privacy-First Auth & User Profile Types
// NEVER store Aadhaar numbers, bank credentials, or sensitive identity documents.
// =============================================================================

import type { LanguageCode } from './domain';

export type UserRole =
  | 'guest'
  | 'farmer'
  | 'scheme_editor'
  | 'admin'
  | 'super_admin';

export type AccountStatus = 'active' | 'suspended' | 'pending_deletion';

export type LandholdingCategory =
  | 'marginal'
  | 'small'
  | 'medium'
  | 'large'
  | 'tenant'
  | 'sharecropper'
  | 'landless_laborer';

export interface UserProfile {
  id: string;
  display_name: string;
  phone?: string | null;
  email?: string | null;
  preferred_language: LanguageCode;
  state_code: string;
  district_code?: string | null;
  primary_crops: string[];
  landholding_category?: LandholdingCategory | null;
  account_status: AccountStatus;
  created_at: string;
  updated_at?: string;
}

export interface AuthSession {
  userId: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  profile: UserProfile;
  expiresAt?: string | null;
  isDemoSession: boolean;
}

export interface SavedSchemeRecord {
  id: string;
  user_id: string;
  scheme_id: string;
  notes?: string | null;
  created_at: string;
}

export interface UserPreferences {
  user_id: string;
  preferred_language: LanguageCode;
  default_state_code: string;
  default_district_code?: string | null;
  track_recently_viewed: boolean;
  recently_viewed_scheme_ids: string[];
  farmer_category?: LandholdingCategory | null;
  irrigation_type?: 'rainfed' | 'canal' | 'borewell' | 'drip_sprinkler' | 'none' | null;
  landholding_acres?: number | null;
  updated_at?: string;
}

export type SignInCredentials =
  | { email: string; password: string }
  | { phone: string; password: string };

export interface SignUpInput {
  email?: string;
  phone?: string;
  password: string;
  display_name: string;
  preferred_language?: LanguageCode;
  state_code?: string;
  district_code?: string;
  primary_crops?: string[];
  landholding_category?: LandholdingCategory;
}
