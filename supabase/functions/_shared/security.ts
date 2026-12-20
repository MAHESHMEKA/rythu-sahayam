// Shared security, CORS, JWT verification, and DB role enforcement helpers
// for Rythu Sahayam Supabase Edge Functions.

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export type DbUserRole = "farmer" | "scheme_editor" | "admin" | "super_admin";
export type AccountStatus = "active" | "suspended" | "pending_deletion";

export const ROLE_RANK: Record<DbUserRole, number> = {
  farmer: 1,
  scheme_editor: 2,
  admin: 3,
  super_admin: 4,
};

export interface AuthenticatedActor {
  userId: string;
  email: string | null;
  phone: string | null;
  role: DbUserRole;
  accountStatus: AccountStatus;
  accessToken: string;
}

export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function resolveAllowedOrigin(req: Request): string {
  const reqOrigin = req.headers.get("origin");
  const configured = Deno.env.get("ALLOWED_ORIGINS")?.trim();

  if (configured) {
    const allowlist = configured
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (allowlist.includes("*")) {
      return reqOrigin ?? "*";
    }
    if (reqOrigin && allowlist.includes(reqOrigin)) {
      return reqOrigin;
    }
    return allowlist[0] ?? "http://localhost:5173";
  }

  // Local development & Supabase preview defaults
  if (
    reqOrigin &&
    (reqOrigin.startsWith("http://localhost:") ||
      reqOrigin.startsWith("http://127.0.0.1:") ||
      reqOrigin.startsWith("https://"))
  ) {
    return reqOrigin;
  }

  return "*";
}

export function buildCorsHeaders(req: Request): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": resolveAllowedOrigin(req),
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
}

export function handleCorsPreflight(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 204, headers: buildCorsHeaders(req) });
  }
  return null;
}

export function jsonResponse(
  req: Request,
  status: number,
  payload: Record<string, unknown>,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export function errorResponse(req: Request, err: unknown): Response {
  if (err instanceof HttpError) {
    return jsonResponse(req, err.status, {
      error: err.code,
      message: err.message,
    });
  }
  console.error("Unhandled edge function error:", err);
  return jsonResponse(req, 500, {
    error: "internal_error",
    message: "An unexpected server error occurred.",
  });
}

export function getSupabaseClients(userToken?: string): {
  anonClient: SupabaseClient;
  adminClient: SupabaseClient;
  userClient: SupabaseClient | null;
} {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
    Deno.env.get("SUPABASE_SECRET_KEY");

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new HttpError(
      500,
      "server_misconfigured",
      "Required Supabase runtime environment variables are missing.",
    );
  }

  const anonClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const userClient = userToken
    ? createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${userToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    : null;

  return { anonClient, adminClient, userClient };
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function requireAuthenticatedRole(
  req: Request,
  minRole: DbUserRole,
  options: { allowSuspended?: boolean } = {},
): Promise<{
  actor: AuthenticatedActor;
  adminClient: SupabaseClient;
  userClient: SupabaseClient;
}> {
  const token = extractBearerToken(req);
  if (!token) {
    throw new HttpError(
      401,
      "unauthorized",
      "Missing or invalid Bearer authorization token.",
    );
  }

  const { anonClient, adminClient, userClient } = getSupabaseClients(token);
  if (!userClient) {
    throw new HttpError(401, "unauthorized", "Unable to initialize user client.");
  }

  const { data: authData, error: authError } = await anonClient.auth.getUser(
    token,
  );
  if (authError || !authData.user) {
    throw new HttpError(
      401,
      "invalid_token",
      "Authentication token is invalid or expired.",
    );
  }

  const user = authData.user;

  // Always resolve role & account status from database tables (never client metadata).
  const [{ data: roleRow, error: roleError }, { data: profileRow, error: profileError }] =
    await Promise.all([
      adminClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle(),
      adminClient
        .from("profiles")
        .select("account_status")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

  if (roleError || profileError) {
    throw new HttpError(
      500,
      "authorization_lookup_failed",
      "Failed to verify account authorization state.",
    );
  }

  const role = (roleRow?.role ?? "farmer") as DbUserRole;
  const accountStatus = (profileRow?.account_status ?? "active") as AccountStatus;

  if (accountStatus === "pending_deletion") {
    throw new HttpError(
      403,
      "account_pending_deletion",
      "This account is pending deletion.",
    );
  }

  if (!options.allowSuspended && accountStatus !== "active") {
    throw new HttpError(
      403,
      "account_suspended",
      "Account is suspended and cannot perform this action.",
    );
  }

  if (ROLE_RANK[role] < ROLE_RANK[minRole]) {
    throw new HttpError(
      403,
      "forbidden",
      `Role '${minRole}' or higher is required for this operation.`,
    );
  }

  return {
    actor: {
      userId: user.id,
      email: user.email ?? null,
      phone: user.phone ?? null,
      role,
      accountStatus,
      accessToken: token,
    },
    adminClient,
    userClient,
  };
}

export async function writeImmutableAuditLog(
  adminClient: SupabaseClient,
  params: {
    actorUserId: string | null;
    actorRole: DbUserRole | null;
    actionType: string;
    targetTable: string;
    targetId: string | null;
    summary: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  const { error } = await adminClient.from("admin_activity_logs").insert({
    actor_user_id: params.actorUserId,
    actor_role: params.actorRole,
    action_type: params.actionType,
    target_table: params.targetTable,
    target_id: params.targetId,
    summary: params.summary,
    metadata: params.metadata ?? {},
  });

  if (error) {
    console.error("Failed to write admin_activity_logs:", error.message);
    throw new HttpError(
      500,
      "audit_log_failed",
      "Operation aborted because audit log persistence failed.",
    );
  }
}
