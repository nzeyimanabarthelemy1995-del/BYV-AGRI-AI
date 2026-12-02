import { base44 } from "@/api/base44Client";

// Audit logging foundation. Fire-and-forget: audit must never block the primary
// action or surface errors to the user. RLS lets platform admins read all logs;
// users read their own. Writes are open to any authenticated user so the app can
// log actions on behalf of the acting user.
//
// Pass the `user` from useAuth() when available to avoid an extra me() call.
export async function logAudit({ user, action, resource, resource_id = "", result = "success", organization_id, meta }) {
  try {
    const actor = user || (await base44.auth.me());
    await base44.entities.AuditLog.create({
      user_id: actor.id,
      user_email: actor.email || "",
      user_name: actor.full_name || "",
      organization_id: organization_id || actor.data?.organization_id || "",
      action,
      resource,
      resource_id,
      result,
      meta: meta ? JSON.stringify(meta) : "",
    });
  } catch {
    // Silently ignore — audit must not break the primary operation.
  }
}