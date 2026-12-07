import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Reads the signed-in user's own profile (RLS), so the frontend needs no service-role key. */
export async function getProfile(userId: string): Promise<{ plan: "free" | "pro"; credits: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("plan,credits").eq("id", userId).maybeSingle();
  if (error) throw new Error(`Could not load your account: ${error.message}`);
  return { plan: data?.plan === "pro" ? "pro" : "free", credits: data?.credits ?? 0 };
}
