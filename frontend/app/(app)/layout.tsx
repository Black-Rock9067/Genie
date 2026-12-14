import { AppShell, type ShellNotification } from "@/components/app-shell";
import { getAccount, getLibrary, getUser, firstName } from "@/lib/app-data";
import { formatDate } from "@/lib/plan";
import { FREE_CREDITS, PRO_MONTHLY_CREDITS } from "@/lib/limits";
import { PAYMENTS_ENABLED } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const [account, library] = await Promise.all([getAccount(), getLibrary()]);
  const { plan, credits, cancelScheduled, periodEnd } = account;
  const until = formatDate(periodEnd);

  const notifications: ShellNotification[] = [];
  if (credits <= 0) {
    notifications.push({
      id: "no-credits",
      tone: "warning",
      title: plan === "pro" ? "You've used all your credits this month" : "You've used your free videos",
      body: "",
      href: PAYMENTS_ENABLED ? "/pricing" : "/settings",
    });
  }
  if (plan === "pro" && cancelScheduled && until) {
    notifications.push({ id: "cancel", tone: "warning", title: `Pro ends on ${until}`, body: "", href: "/pricing" });
  }
  if (library.length === 0) {
    notifications.push({ id: "welcome", tone: "info", title: "Paste your first YouTube link to get started", body: "", href: "/new" });
  }

  return (
    <AppShell
      user={{ email: user.email ?? "", name: firstName(user) }}
      plan={plan}
      credits={credits}
      creditTotal={plan === "pro" ? PRO_MONTHLY_CREDITS : FREE_CREDITS}
      renewal={until ? (cancelScheduled ? `Pro ends ${until}` : `Resets ${until}`) : plan === "pro" ? "Pro plan" : "Free plan"}
      library={library.map((v) => ({ videoId: v.videoId, title: v.title }))}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
