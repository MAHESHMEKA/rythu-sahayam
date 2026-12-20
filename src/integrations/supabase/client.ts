// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Typed Supabase Browser Client
// Initialized ONLY when VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
// are present. Uses the public publishable key; RLS enforces authorization.
// =============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { envConfig } from '../../config/env';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!envConfig.isSupabaseConfigured) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(
      envConfig.supabaseUrl,
      envConfig.supabasePublishableKey,
      {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      }
    );
  }

  return cachedClient;
}

export function requireSupabaseClient(): SupabaseClient {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase client is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or switch VITE_APP_MODE=demo.'
    );
  }
  return client;
}

export function isSupabaseReady(): boolean {
  return getSupabaseClient() !== null;
}

export const supabase: SupabaseClient | null = getSupabaseClient();
