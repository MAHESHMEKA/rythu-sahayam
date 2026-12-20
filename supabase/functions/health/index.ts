// health Edge Function
// Public non-sensitive platform health summary, with optional authenticated admin diagnostics.

import {
  errorResponse,
  extractBearerToken,
  getSupabaseClients,
  handleCorsPreflight,
  HttpError,
  jsonResponse,
  requireAuthenticatedRole,
} from "../_shared/security.ts";

Deno.serve(async (req: Request): Promise<Response> => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "GET") {
      throw new HttpError(405, "method_not_allowed", "Use GET.");
    }

    const { anonClient } = getSupabaseClients();
    const startedMs = performance.now();

    const { data: publicSummary, error: rpcError } = await anonClient.rpc(
      "get_public_health_summary",
    );

    const latencyMs = Math.round(performance.now() - startedMs);

    if (rpcError) {
      throw new HttpError(
        503,
        "database_unreachable",
        "Unable to retrieve database health summary.",
      );
    }

    const responsePayload: Record<string, unknown> = {
      service: "rythu-sahayam-edge",
      status: "healthy",
      latency_ms: latencyMs,
      database: publicSummary,
    };

    // Only include admin diagnostics if caller supplies a valid admin/super_admin JWT.
    if (extractBearerToken(req)) {
      try {
        const { actor, userClient } = await requireAuthenticatedRole(req, "admin");
        const { data: adminStats } = await userClient.rpc("admin_dashboard_stats");
        if (adminStats) {
          responsePayload.admin_diagnostics = {
            viewer_role: actor.role,
            stats: adminStats,
          };
        }
      } catch {
        // Ignore invalid/non-admin tokens for public health check; never leak diagnostics.
      }
    }

    return jsonResponse(req, 200, responsePayload);
  } catch (err) {
    return errorResponse(req, err);
  }
});
