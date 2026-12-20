// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Runtime Environment Configuration
// Reads ONLY public Vite client environment variables (VITE_*).
// Never reference private/service-role keys in client code.
// =============================================================================

export type AppMode = 'demo' | 'production';

export interface EnvConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  requestedMode: AppMode;
  effectiveMode: AppMode;
  isSupabaseConfigured: boolean;
  isDemoMode: boolean;
  isProductionMisconfigured: boolean;
  enableGoogleAuth: boolean;
}

function readStringEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getEnvConfig(): EnvConfig {
  const supabaseUrl = readStringEnv(import.meta.env.VITE_SUPABASE_URL);
  const supabasePublishableKey = readStringEnv(
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  );
  const rawMode = readStringEnv(import.meta.env.VITE_APP_MODE).toLowerCase();
  const requestedMode: AppMode =
    rawMode === 'production' ? 'production' : 'demo';

  const enableGoogleAuth =
    readStringEnv(import.meta.env.VITE_ENABLE_GOOGLE_AUTH).toLowerCase() ===
    'true';

  const isSupabaseConfigured =
    isValidHttpUrl(supabaseUrl) && supabasePublishableKey.length > 0;

  const isProductionMisconfigured =
    requestedMode === 'production' && !isSupabaseConfigured;

  const isDemoMode = requestedMode === 'demo' || !isSupabaseConfigured;
  const effectiveMode: AppMode = isDemoMode ? 'demo' : 'production';

  return {
    supabaseUrl,
    supabasePublishableKey,
    requestedMode,
    effectiveMode,
    isSupabaseConfigured,
    isDemoMode,
    isProductionMisconfigured,
    enableGoogleAuth,
  };
}

export const envConfig: EnvConfig = getEnvConfig();

// Temporarily hide Sign In, Sign Up, Account, and Admin portals until ready.
// Set VITE_ENABLE_PORTALS=true in env (or switch this to true) to restore.
export const SHOW_AUTH_AND_ADMIN_PORTALS =
  readStringEnv(import.meta.env.VITE_ENABLE_PORTALS).toLowerCase() === 'true';
