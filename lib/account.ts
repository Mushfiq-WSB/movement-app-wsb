import { supabase, adminCall, type Profile } from "./supabase";

/** Saves name/designation, and optionally a new password and email, for the signed-in user. */
export async function saveMyAccount(
  profile: Profile,
  v: { full_name: string; designation: string; email: string; password?: string; finishSetup?: boolean }
) {
  const full_name = v.full_name.trim();
  const designation = v.designation.trim();
  const email = v.email.trim().toLowerCase();
  if (!full_name) throw new Error("Enter your full name.");
  if (!designation) throw new Error("Enter your designation.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email.");

  if (v.password) {
    const { error } = await supabase.auth.updateUser({ password: v.password });
    if (error) throw new Error(error.message);
  }
  const patch: Record<string, unknown> = { full_name, designation };
  if (v.finishSetup) patch.setup_done = true;
  const { error } = await supabase.from("profiles").update(patch).eq("id", profile.id);
  if (error) throw new Error(error.message);

  if (email !== (profile.email || "").toLowerCase()) {
    await adminCall({ action: "update_my_email", email });
    await supabase.auth.refreshSession();
  }
}

export function checkPassword(p: string, confirm: string) {
  if (p.length < 8) return "Password must be at least 8 characters.";
  if (p !== confirm) return "The two passwords do not match.";
  return "";
}
