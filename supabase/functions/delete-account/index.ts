// delete-account Edge Function
// Allows an authenticated user to permanently delete their own account.
// Enforces explicit confirmation, last-super-admin protection, and immutable audit logging.

import {
  errorResponse,
  handleCorsPreflight,
  HttpError,
  jsonResponse,
  requireAuthenticatedRole,
  writeImmutableAuditLog,
} from "../_shared/security.ts";

interface DeleteAccountRequest {
  confirm?: boolean;
  confirmationText?: string;
}

Deno.serve(async (req: Request): Promise<Response> => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "POST" && req.method !== "DELETE") {
      throw new HttpError(405, "method_not_allowed", "Use POST or DELETE.");
    }

    const { actor, adminClient } = await requireAuthenticatedRole(req, "farmer", {
      allowSuspended: true,
    });

    let body: DeleteAccountRequest = {};
    try {
      const text = await req.text();
      if (text.trim().length > 0) {
        body = JSON.parse(text) as DeleteAccountRequest;
      }
    } catch {
      throw new HttpError(400, "invalid_json", "Request body must be valid JSON.");
    }

    const isConfirmed =
      body.confirm === true || body.confirmationText?.trim().toUpperCase() === "DELETE";
    if (!isConfirmed) {
      throw new HttpError(
        400,
        "confirmation_required",
        "Explicit confirmation ({ confirm: true } or { confirmationText: 'DELETE' }) is required.",
      );
    }

    // Protect against deleting the final active super_admin account.
    if (actor.role === "super_admin") {
      const { data: superAdmins, error: saError } = await adminClient
        .from("user_roles")
        .select("user_id, profiles!inner(account_status)")
        .eq("role", "super_admin");

      if (saError) {
        throw new HttpError(500, "super_admin_check_failed", "Failed to verify super_admin quorum.");
      }

      const activeSuperAdmins = (superAdmins ?? []).filter((row) => {
        const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return prof?.account_status === "active";
      });

      if (activeSuperAdmins.length <= 1) {
        throw new HttpError(
          409,
          "last_super_admin",
          "Cannot delete the final active super_admin account. Promote another super_admin first.",
        );
      }
    }

    // Mark profile pending_deletion before cascading deletion.
    await adminClient
      .from("profiles")
      .update({ account_status: "pending_deletion" })
      .eq("id", actor.userId);

    // Record immutable audit event prior to deleting auth.users (FK sets actor_user_id = NULL on cascade).
    await writeImmutableAuditLog(adminClient, {
      actorUserId: actor.userId,
      actorRole: actor.role,
      actionType: "self_delete_account",
      targetTable: "auth.users",
      targetId: actor.userId,
      summary: `User initiated permanent self-service account deletion (role=${actor.role}).`,
      metadata: {
        initiated_by_self: true,
        previous_role: actor.role,
      },
    });

    await Promise.all([
      adminClient.from("saved_schemes").delete().eq("user_id", actor.userId),
      adminClient.from("user_preferences").delete().eq("user_id", actor.userId),
    ]);

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(
      actor.userId,
    );
    if (deleteError) {
      throw new HttpError(
        500,
        "auth_delete_failed",
        "Failed to complete account deletion in authentication service.",
      );
    }

    return jsonResponse(req, 200, {
      deleted: true,
      user_id: actor.userId,
      message: "Account and personal data permanently deleted.",
    });
  } catch (err) {
    return errorResponse(req, err);
  }
});
