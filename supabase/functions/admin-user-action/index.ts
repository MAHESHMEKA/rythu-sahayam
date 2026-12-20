// admin-user-action Edge Function
// Audited user role & lifecycle governance for admin and super_admin operators.
// Strictly verifies JWT + DB role and enforces privilege boundaries.

import {
  type DbUserRole,
  errorResponse,
  handleCorsPreflight,
  HttpError,
  jsonResponse,
  requireAuthenticatedRole,
  writeImmutableAuditLog,
} from "../_shared/security.ts";

type AdminUserActionType =
  | "assign_role"
  | "suspend"
  | "reactivate"
  | "initiate_deletion"
  | "delete_user";

interface AdminUserActionPayload {
  action?: AdminUserActionType;
  targetUserId?: string;
  newRole?: DbUserRole;
  reason?: string;
}

const VALID_ROLES: ReadonlySet<string> = new Set([
  "farmer",
  "scheme_editor",
  "admin",
  "super_admin",
]);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request): Promise<Response> => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "method_not_allowed", "Use POST.");
    }

    const { actor, adminClient, userClient } = await requireAuthenticatedRole(
      req,
      "admin",
    );

    let body: AdminUserActionPayload;
    try {
      body = (await req.json()) as AdminUserActionPayload;
    } catch {
      throw new HttpError(400, "invalid_json", "Request body must be valid JSON.");
    }

    const action = body.action;
    const targetUserId = body.targetUserId?.trim() ?? "";
    const reason = body.reason?.trim() || null;

    if (
      !action ||
      ![
        "assign_role",
        "suspend",
        "reactivate",
        "initiate_deletion",
        "delete_user",
      ].includes(action)
    ) {
      throw new HttpError(
        400,
        "invalid_action",
        "action must be one of: assign_role, suspend, reactivate, initiate_deletion, delete_user.",
      );
    }

    if (!UUID_PATTERN.test(targetUserId)) {
      throw new HttpError(400, "invalid_target_user_id", "targetUserId must be a valid UUID.");
    }

    if (targetUserId === actor.userId) {
      throw new HttpError(
        403,
        "self_action_forbidden",
        "Administrators cannot alter their own role, status, or delete themselves here.",
      );
    }

    if (action === "assign_role") {
      if (!body.newRole || !VALID_ROLES.has(body.newRole)) {
        throw new HttpError(400, "invalid_role", "Valid newRole is required for assign_role.");
      }

      if (
        actor.role === "admin" &&
        (body.newRole === "admin" || body.newRole === "super_admin")
      ) {
        throw new HttpError(
          403,
          "forbidden_role_escalation",
          "Only super_admin can assign admin or super_admin roles.",
        );
      }

      const { data, error } = await userClient.rpc("assign_user_role", {
        p_target_user_id: targetUserId,
        p_new_role: body.newRole,
        p_reason: reason,
      });

      if (error) {
        const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 400;
        throw new HttpError(status, "assign_role_failed", error.message);
      }

      return jsonResponse(req, 200, { ok: true, action, result: data });
    }

    if (action === "suspend" || action === "reactivate") {
      const targetStatus = action === "suspend" ? "suspended" : "active";
      const { data, error } = await userClient.rpc("set_user_account_status", {
        p_target_user_id: targetUserId,
        p_new_status: targetStatus,
        p_reason: reason,
      });

      if (error) {
        const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 400;
        throw new HttpError(status, "account_status_update_failed", error.message);
      }

      return jsonResponse(req, 200, { ok: true, action, result: data });
    }

    // initiate_deletion / delete_user: exclusively super_admin
    if (actor.role !== "super_admin") {
      throw new HttpError(
        403,
        "super_admin_required",
        "Only super_admin can initiate deletion or delete another user account.",
      );
    }

    if (action === "initiate_deletion") {
      const { data, error } = await userClient.rpc("set_user_account_status", {
        p_target_user_id: targetUserId,
        p_new_status: "pending_deletion",
        p_reason: reason ?? "Account deletion initiated by super_admin",
      });
      if (error) {
        const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : error.code === "22023" ? 409 : 400;
        throw new HttpError(status, "initiate_deletion_failed", error.message);
      }

      return jsonResponse(req, 200, {
        ok: true,
        action,
        result: data,
      });
    }

    const { data: targetRoleRow, error: targetRoleError } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", targetUserId)
      .maybeSingle();

    if (targetRoleError) {
      throw new HttpError(500, "lookup_failed", "Failed to look up target user role.");
    }
    if (!targetRoleRow) {
      throw new HttpError(404, "user_not_found", "Target user does not exist.");
    }

    if (targetRoleRow.role === "super_admin") {
      const { data: superAdmins } = await adminClient
        .from("user_roles")
        .select("user_id, profiles!inner(account_status)")
        .eq("role", "super_admin");

      const activeSuperAdmins = (superAdmins ?? []).filter((row) => {
        const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return prof?.account_status === "active";
      });

      if (activeSuperAdmins.length <= 1) {
        throw new HttpError(
          409,
          "last_super_admin",
          "Cannot delete the final active super_admin account.",
        );
      }
    }

    await adminClient
      .from("profiles")
      .update({ account_status: "pending_deletion" })
      .eq("id", targetUserId);

    await writeImmutableAuditLog(adminClient, {
      actorUserId: actor.userId,
      actorRole: actor.role,
      actionType: "admin_delete_user",
      targetTable: "auth.users",
      targetId: targetUserId,
      summary: `Super admin deleted user ${targetUserId}.`,
      metadata: {
        deleted_user_role: targetRoleRow.role,
        reason,
      },
    });

    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(
      targetUserId,
    );
    if (deleteErr) {
      throw new HttpError(500, "delete_user_failed", deleteErr.message);
    }

    return jsonResponse(req, 200, {
      ok: true,
      action,
      deleted_user_id: targetUserId,
    });
  } catch (err) {
    return errorResponse(req, err);
  }
});
