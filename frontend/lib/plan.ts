import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  plan: "free" | "pro";
  credits: number;
  /** Pro was cancelled and ends at `periodEnd`; no further charges. */
  cancelScheduled: boolean;
  /** When the paid month ends (renews, or ends if cancelled). ISO string, or null. */
  periodEnd: string | null;
  /** Which processor holds the subscription (decides where cancel goes). */
  provider: "razorpay" | "stripe";
};

/** Reads the signed-in user's own profile (RLS), so the frontend needs no service-role key. */
export async function getProfile(userId: string): Promise<Profile> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("plan,credits,cancel_at_period_end,current_period_end,stripe_subscription_id")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load your account: ${error.message}`);
  return {
    plan: data?.plan === "pro" ? "pro" : "free",
    credits: data?.credits ?? 0,
    cancelScheduled: data?.cancel_at_period_end === true,
    periodEnd: data?.current_period_end ?? null,
    provider: data?.stripe_subscription_id ? "stripe" : "razorpay",
  };
}

/** "15 Jan 2027", for renewal and end dates (UTC, so the day is the same worldwide). */
export function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
