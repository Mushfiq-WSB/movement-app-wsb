// Movement Register: account management (runs with the service role, checks the caller itself).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const ROLES = ["admin", "auditor", "staff"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Not signed in" }, 401);
  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userData?.user) return json({ error: "Session expired, please log in again" }, 401);
  const caller = userData.user;

  const { data: me } = await admin.from("profiles").select("role, active").eq("id", caller.id).single();
  if (!me || !me.active) return json({ error: "Your account is not active" }, 403);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const action = String(body.action || "");

  try {
    // ---- Any active user: change own email (no confirmation mail needed) ----
    if (action === "update_my_email") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Enter a valid email" }, 400);
      const { error } = await admin.auth.admin.updateUserById(caller.id, { email, email_confirm: true });
      if (error) return json({ error: error.message }, 400);
      await admin.from("profiles").update({ email }).eq("id", caller.id);
      return json({ ok: true });
    }

    // ---- Everything below is admin only ----
    if (me.role !== "admin") return json({ error: "Only an admin can do this" }, 403);

    if (action === "create_user") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const role = String(body.role || "staff");
      const full_name = String(body.full_name || "").trim() || null;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Enter a valid email" }, 400);
      if (password.length < 6) return json({ error: "Temporary password must be at least 6 characters" }, 400);
      if (!ROLES.includes(role)) return json({ error: "Invalid role" }, 400);
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, app_metadata: { role },
      });
      if (error) return json({ error: error.message }, 400);
      await admin.from("profiles")
        .update({ role, active: true, setup_done: false, full_name, email })
        .eq("id", data.user.id);
      return json({ ok: true, id: data.user.id });
    }

    const userId = String(body.user_id || "");
    if (!userId) return json({ error: "user_id missing" }, 400);

    // The owner account can only be changed by the owner
    const { data: targetRow } = await admin.from("profiles").select("is_owner").eq("id", userId).single();
    if (targetRow?.is_owner && userId !== caller.id) return json({ error: "This account is protected" }, 403);

    if (action === "reset_password") {
      const password = String(body.password || "");
      if (password.length < 6) return json({ error: "Temporary password must be at least 6 characters" }, 400);
      const { error } = await admin.auth.admin.updateUserById(userId, { password });
      if (error) return json({ error: error.message }, 400);
      await admin.from("profiles").update({ setup_done: false }).eq("id", userId);
      return json({ ok: true });
    }

    if (action === "set_role" || action === "set_active") {
      const patch: Record<string, unknown> = {};
      if (action === "set_role") {
        const role = String(body.role || "");
        if (!ROLES.includes(role)) return json({ error: "Invalid role" }, 400);
        patch.role = role;
      } else {
        patch.active = !!body.active;
      }
      // Never leave the system without an active admin
      const losingAdmin = (action === "set_role" && patch.role !== "admin") || (action === "set_active" && !patch.active);
      if (losingAdmin) {
        const { data: target } = await admin.from("profiles").select("role, active").eq("id", userId).single();
        if (target?.role === "admin" && target.active) {
          const { count } = await admin.from("profiles").select("id", { count: "exact", head: true })
            .eq("role", "admin").eq("active", true);
          if ((count || 0) <= 1) return json({ error: "At least one active admin is required" }, 400);
        }
      }
      const { error } = await admin.from("profiles").update(patch).eq("id", userId);
      if (error) return json({ error: error.message }, 400);
      if (action === "set_active") {
        await admin.auth.admin.updateUserById(userId, { ban_duration: patch.active ? "none" : "876000h" });
      }
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message || "Server error" }, 500);
  }
});
