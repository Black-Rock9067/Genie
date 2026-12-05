import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getPlan(): Promise<"free" | "pro"> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("plan").maybeSingle();
  return data?.plan === "pro" ? "pro" : "free";
}

/** Start of the current day in India (IST, UTC+5:30) as a UTC ISO string. */
export function startOfTodayIST(now = new Date()): string {
  const offsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + offsetMs);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - offsetMs).toISOString();
}

export async function countTodayUsage(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("usage")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startOfTodayIST());
  return count ?? 0;
}

export { FREE_DAILY_LIMIT } from "@/lib/limits";
