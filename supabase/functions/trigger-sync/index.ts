// trigger-sync Edge Function
// Allows active admin or super_admin users to enqueue/dispatch a government scheme
// synchronization job run and records an immutable audit trail entry.

import {
  errorResponse,
  handleCorsPreflight,
  HttpError,
  jsonResponse,
  requireAuthenticatedRole,
  writeImmutableAuditLog,
} from "../_shared/security.ts";

interface TriggerSyncPayload {
  sourceKeys?: string[];
  mode?: "check_sources" | "dispatch_webhook";
}

Deno.serve(async (req: Request): Promise<Response> => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "method_not_allowed", "Use POST.");
    }

    const { actor, adminClient } = await requireAuthenticatedRole(req, "admin");

    let body: TriggerSyncPayload = {};
    try {
      const text = await req.text();
      if (text.trim().length > 0) {
        body = JSON.parse(text) as TriggerSyncPayload;
      }
    } catch {
      throw new HttpError(400, "invalid_json", "Request body must be valid JSON.");
    }

    const requestedKeys = Array.isArray(body.sourceKeys)
      ? body.sourceKeys.map((k) => String(k).trim()).filter(Boolean)
      : [];

    let sourcesQuery = adminClient
      .from("government_sources")
      .select("id, connector_key, name, is_enabled")
      .eq("is_enabled", true);

    if (requestedKeys.length > 0) {
      sourcesQuery = sourcesQuery.in("connector_key", requestedKeys);
    }

    const { data: enabledSources, error: srcErr } = await sourcesQuery;
    if (srcErr) {
      throw new HttpError(500, "source_query_failed", "Failed to query enabled government sources.");
    }

    const { data: jobRow, error: jobErr } = await adminClient
      .from("system_job_logs")
      .insert({
        job_name: "admin_triggered_scheme_sync",
        triggered_by: actor.userId,
        status: "running",
        records_checked: enabledSources?.length ?? 0,
        updates_detected: 0,
        details: {
          mode: body.mode ?? "check_sources",
          requested_source_keys: requestedKeys,
          enabled_source_keys: (enabledSources ?? []).map((s) => s.connector_key),
        },
      })
      .select("id")
      .single();

    if (jobErr || !jobRow) {
      throw new HttpError(500, "job_log_insert_failed", "Failed to record sync job start.");
    }

    const webhookUrl = Deno.env.get("AUTOMATION_SYNC_WEBHOOK_URL")?.trim();
    const webhookToken = Deno.env.get("AUTOMATION_SYNC_WEBHOOK_TOKEN")?.trim();

    let dispatched = false;
    let finalStatus: "succeeded" | "partial" | "failed" = "succeeded";
    let errorMessage: string | null = null;
    let message =
      "Sync request logged in system_job_logs. Run the Python automation worker (`python -m automation.cli`) or configure AUTOMATION_SYNC_WEBHOOK_URL for remote runner dispatch.";

    if (webhookUrl) {
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (webhookToken) {
          headers["Authorization"] = `Bearer ${webhookToken}`;
        }
        const dispatchResp = await fetch(webhookUrl, {
          method: "POST",
          headers,
          body: JSON.stringify({
            job_id: jobRow.id,
            triggered_by: actor.userId,
            source_keys: requestedKeys,
          }),
        });
        if (!dispatchResp.ok) {
          finalStatus = "failed";
          errorMessage = `Automation runner returned HTTP ${dispatchResp.status}.`;
          message = errorMessage;
        } else {
          dispatched = true;
          message = "Sync job dispatched to configured automation runner.";
        }
      } catch (err) {
        finalStatus = "failed";
        errorMessage =
          err instanceof Error ? err.message : "Webhook dispatch failed.";
        message = errorMessage;
      }
    }

    await adminClient
      .from("system_job_logs")
      .update({
        status: finalStatus,
        finished_at: new Date().toISOString(),
        error_message: errorMessage,
      })
      .eq("id", jobRow.id);

    await writeImmutableAuditLog(adminClient, {
      actorUserId: actor.userId,
      actorRole: actor.role,
      actionType: "trigger_sync",
      targetTable: "system_job_logs",
      targetId: jobRow.id,
      summary: `Triggered scheme intelligence sync (${finalStatus}, sources=${enabledSources?.length ?? 0}).`,
      metadata: {
        dispatched,
        requested_source_keys: requestedKeys,
        final_status: finalStatus,
      },
    });

    return jsonResponse(req, finalStatus === "failed" ? 502 : 200, {
      job_id: jobRow.id,
      status: finalStatus,
      dispatched,
      checked_sources_count: enabledSources?.length ?? 0,
      message,
    });
  } catch (err) {
    return errorResponse(req, err);
  }
});
