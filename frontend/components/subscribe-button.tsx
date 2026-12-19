"use client";
import { apiFetch } from "@/lib/api-client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

type CheckoutResponse = { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  prefill?: { email?: string };
  theme?: { color: string };
  handler: (response: CheckoutResponse) => void;
  modal?: { ondismiss?: () => void };
};
declare global {
  interface Window {
    Razorpay?: new (o: RazorpayOptions) => { open: () => void };
  }
}

function loadCheckout(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

type Props = {
  /** Razorpay (India, rupees) or Stripe (everywhere else, US dollars). */
  provider: "razorpay" | "stripe";
  /** Formatted monthly price, e.g. "₹299" or "$5". */
  price: string;
  isPro: boolean;
  /** Pro was cancelled and runs until `periodEnd`. */
  cancelScheduled?: boolean;
  /** Formatted end/renewal date, e.g. "15 Jan 2027". */
  periodEnd?: string | null;
};

export function SubscribeButton({ provider, price, isPro, cancelScheduled = false, periodEnd = null }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "activating">("idle");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function goToDashboard(delayMs: number) {
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, delayMs);
  }

  // The API checks Razorpay's signature and the payment itself before granting Pro. The webhook
  // grants it too, so a dropped connection here never loses a paid upgrade.
  async function confirm(response: CheckoutResponse) {
    setState("activating");
    const res = await apiFetch("/api/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(response),
    }).catch(() => null);
    if (!res?.ok) {
      const json = await res?.json().catch(() => null);
      setError(json?.error?.message ?? "We couldn't confirm your payment yet. Check back in a few minutes before paying again.");
      setState("idle");
      return;
    }
    if (res.status === 202) {
      setNotice("Payment received. Pro switches on within a minute; you don't need to pay again.");
      goToDashboard(6000);
      return;
    }
    goToDashboard(1200);
  }

  async function start() {
    setError(null);
    setNotice(null);
    setState("loading");
    try {
      if (provider === "stripe") {
        // Stripe hosts the payment page; the webhook switches Pro on once it is paid.
        const res = await apiFetch("/api/stripe/checkout", { method: "POST" });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.url) throw new Error(json?.error?.message ?? "Couldn't start checkout.");
        window.location.assign(json.url);
        return;
      }
      const res = await apiFetch("/api/razorpay/subscribe", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't start checkout.");
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error("Couldn't load the payment window. Check your connection.");

      new window.Razorpay({
        key: json.keyId,
        subscription_id: json.subscriptionId,
        name: SITE_NAME,
        description: `Pro plan — ${price}/month`,
        prefill: { email: json.email ?? undefined },
        theme: { color: "#7c3aed" },
        handler: (response) => void confirm(response),
        modal: { ondismiss: () => setState("idle") },
      }).open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (isPro) return <ManageSubscription provider={provider} cancelScheduled={cancelScheduled} periodEnd={periodEnd} />;
  return (
    <div className="space-y-2">
      <Button className="w-full" onClick={start} disabled={state !== "idle"}>
        {state === "loading" ? "Starting…" : state === "activating" ? "Activating Pro…" : `Subscribe for ${price}/month`}
      </Button>
      <p className="text-center text-xs text-muted-foreground">Renews monthly until you cancel. See the <Link className="underline" href="/refund">cancellation &amp; refund policy</Link>.</p>
      {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function ManageSubscription({ provider, cancelScheduled, periodEnd }: { provider: "razorpay" | "stripe"; cancelScheduled: boolean; periodEnd: string | null }) {
  const [state, setState] = useState<"idle" | "loading" | "cancelled">(cancelScheduled ? "cancelled" : "idle");
  const [error, setError] = useState<string | null>(null);
  const until = periodEnd ? `until ${periodEnd}` : "until the end of the period you paid for";

  async function cancel() {
    if (!window.confirm(`Cancel Pro? You keep access ${until}, and you won't be charged again.`)) return;
    setError(null);
    setState("loading");
    try {
      const res = await apiFetch(`/api/${provider}/cancel`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't cancel. Please try again.");
      setState("cancelled");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "cancelled") {
    return <p className="text-center text-sm">Cancelled. You keep Pro {until}, with no further charges.</p>;
  }
  return (
    <div className="space-y-2">
      <p className="text-center text-sm font-medium">You&apos;re on Pro{periodEnd ? ` · renews ${periodEnd}` : ""}</p>
      <Button variant="outline" className="w-full" onClick={cancel} disabled={state === "loading"}>
        {state === "loading" ? "Cancelling…" : "Cancel subscription"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
