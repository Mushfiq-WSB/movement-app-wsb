import { createClient } from "@supabase/supabase-js";

// Publishable (public) values: safe in a frontend app. Data is protected by Row Level Security.
// Override with NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_KEY in Vercel if needed.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://mgktvmfviadmtmoetcmn.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_rwnbNX_uNXPHj2iA-UgB5A_3CC6hoAN";

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "wsb-movement-auth" },
});

export type Role = "admin" | "auditor" | "staff";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  designation: string | null;
  role: Role;
  active: boolean;
  setup_done: boolean;
  created_at?: string;
  is_owner?: boolean;
};

export type Movement = {
  id: number;
  user_id: string;
  movement_date: string; // YYYY-MM-DD
  movement_type: string;
  place: string | null;
  purpose: string;
  out_time: string | null; // HH:MM:SS
  return_time: string | null;
  remarks: string | null;
  full_name: string | null;
  designation: string | null;
  created_at: string;
};

export type MovementType = { id: number; name: string; active: boolean; sort: number };

export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", auditor: "Auditor", staff: "Staff" };

/** Calls the admin-users Edge Function with the current session. */
export async function adminCall(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("admin-users", { body });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) msg = (await ctx.json()).error || msg;
    } catch {}
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
