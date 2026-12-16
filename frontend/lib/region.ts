import "server-only";
import { headers } from "next/headers";
import { PRO_PRICE_INR, PRO_PRICE_USD, STRIPE_ENABLED } from "@/lib/site";

export type Provider = "razorpay" | "stripe";

/** India pays in rupees through Razorpay; everywhere else pays US dollars through Stripe. Vercel sets the country header. */
export async function getBilling(): Promise<{ provider: Provider; price: string; symbol: string }> {
  const country = (await headers()).get("x-vercel-ip-country");
  // No header (local dev), or Stripe not switched on yet, keeps the original India flow.
  return !STRIPE_ENABLED || !country || country === "IN"
    ? { provider: "razorpay", price: `₹${PRO_PRICE_INR}`, symbol: "₹" }
    : { provider: "stripe", price: `$${PRO_PRICE_USD}`, symbol: "$" };
}
