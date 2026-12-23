import { createClient } from "@supabase/supabase-js";

// Publishable (public) values: safe to ship in a frontend app.
// Override them with NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_KEY in Vercel/Netlify if needed.
const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://udchbrqglqypppiatjhd.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_kZPhFQEOk12wO6RLsG0KKg_zolfOrrH";

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

export type Developer = { id: number; name: string; active: boolean };

export type Report = {
  id: number;
  developer_name: string;
  report_date: string; // YYYY-MM-DD
  status: string;
  tasks: string | null;
  reason: string | null;
  late_work: boolean;
  late_work_note: string | null;
  created_at: string;
  updated_at: string;
};

export const STATUSES = [
  "Office",
  "Work From Home",
  "Visit",
  "Late Office",
  "Half Day",
  "Leave",
] as const;

/** Statuses that need a written reason. */
export const NEEDS_REASON = ["Work From Home", "Late Office", "Half Day", "Leave"];

export const LATE_REASONS = [
  "Worked late last night",
  "Late-night meeting",
  "Traffic",
  "Personal",
  "Other",
];
