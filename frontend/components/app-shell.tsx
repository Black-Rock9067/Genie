"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell, ChevronRight, CreditCard, Download, FileText, FolderOpen, HelpCircle, Home, LayoutDashboard, LogOut, MessageSquare,
  PanelLeftClose, PanelLeftOpen, PenLine, Plus, Search, Settings, Sparkles, Zap, Menu as MenuIcon, X, Film,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { ToastProvider } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";
import { PAYMENTS_ENABLED, SUPPORT_EMAIL } from "@/lib/site";
import { useDebounced } from "@/lib/use-debounced";
import { cn } from "@/lib/utils";

export type ShellNotification = { id: string; title: string; body: string; href?: string; tone: "info" | "warning" };
export type ShellProps = {
  user: { email: string; name: string };
  plan: "free" | "pro";
  credits: number;
  creditTotal: number;
  renewal: string;
  library: { videoId: string; title: string }[];
  notifications: ShellNotification[];
  children: React.ReactNode;
};

const NAV = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "New video", href: "/new", icon: Plus },
  { label: "Library", href: "/library", icon: FolderOpen },
  { label: "AI chat", href: "/library?tab=conversations", icon: MessageSquare },
  { label: "Notes", href: "/library?tab=notes", icon: FileText },
  { label: "My posts", href: "/library?tab=posts", icon: PenLine },
  { label: "Exports", href: "/exports", icon: Download },
] as const;

function useIsActive() {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  return (href: string) => {
    const [path, query] = href.split("?");
    if (query) return pathname === path && query === `tab=${tab}`;
    if (path === "/library") return (pathname === "/library" && !tab) || pathname.startsWith("/video/");
    return pathname === path;
  };
}

function NavLinks({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const isActive = useIsActive();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ label, href, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors [&_svg]:size-[18px] [&_svg]:shrink-0",
              active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              collapsed && "justify-center px-0"
            )}
          >
            <Icon aria-hidden />
            {!collapsed && label}
            {collapsed && <span className="sr-only">{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function UsageCard({ plan, credits, creditTotal, renewal, onNavigate }: Pick<ShellProps, "plan" | "credits" | "creditTotal" | "renewal"> & { onNavigate?: () => void }) {
  const pct = creditTotal ? Math.max(0, Math.min(100, Math.round((credits / creditTotal) * 100))) : 0;
  return (
    <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Usage</p>
        <span className="rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-semibold uppercase text-accent-foreground">{plan}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{credits}</span> / {creditTotal} credits left
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={credits} aria-valuemin={0} aria-valuemax={creditTotal} aria-label="Credits remaining">
        <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{renewal}</p>
      {PAYMENTS_ENABLED && (
        <Link
          href="/pricing"
          onClick={onNavigate}
          className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-primary hover:bg-accent"
        >
          <Zap className="size-4" aria-hidden /> {plan === "free" ? "Upgrade plan" : "Manage plan"}
        </Link>
      )}
    </div>
  );
}

function SidebarBody({ collapsed, onNavigate, usage, user }: { collapsed: boolean; onNavigate?: () => void; usage: Parameters<typeof UsageCard>[0]; user: ShellProps["user"] }) {
  const linkCls = (collapsed: boolean) =>
    cn("flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-[18px]", collapsed && "justify-center px-0");
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <div className={cn("flex h-12 items-center px-2", collapsed && "justify-center px-0")}>
        <Logo href="/dashboard" compact={collapsed} />
      </div>
      <Suspense fallback={null}>
        <NavLinks collapsed={collapsed} onNavigate={onNavigate} />
      </Suspense>
      <div className="mt-auto space-y-1">
        {!collapsed && <UsageCard {...usage} onNavigate={onNavigate} />}
        <Link href="/settings" onClick={onNavigate} className={linkCls(collapsed)} title={collapsed ? "Settings" : undefined}>
          <Settings aria-hidden /> {collapsed ? <span className="sr-only">Settings</span> : "Settings"}
        </Link>
        <a href={`mailto:${SUPPORT_EMAIL}`} className={linkCls(collapsed)} title={collapsed ? "Help & support" : undefined}>
          <HelpCircle aria-hidden /> {collapsed ? <span className="sr-only">Help and support</span> : "Help & support"}
        </a>
        {!collapsed && (
          <div className="flex items-center gap-3 border-t px-2 pt-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{usage.plan === "pro" ? "Pro plan" : "Free plan"}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const crumbs = useMemo(() => {
    if (pathname.startsWith("/video/")) return [{ label: "Videos", href: "/library" }, { label: "Video analysis" }];
    const names: Record<string, string> = { "/dashboard": "Overview", "/new": "New video", "/library": "Library", "/exports": "Exports", "/settings": "Settings" };
    return [{ label: names[pathname] ?? "youtube-bot" }];
  }, [pathname]);
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm md:flex">
      <Link href="/dashboard" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Home">
        <Home className="size-4" />
      </Link>
      {crumbs.map((c, i) => (
        <span key={c.label} className="flex items-center gap-1.5">
          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
          {c.href ? (
            <Link href={c.href} className="text-muted-foreground hover:text-foreground">{c.label}</Link>
          ) : (
            <span aria-current={i === crumbs.length - 1 ? "page" : undefined} className="font-semibold">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function CommandPalette({ open, onClose, library }: { open: boolean; onClose: () => void; library: ShellProps["library"] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const term = useDebounced(q.trim());
  const [found, setFound] = useState<{ term: string; videos: ShellProps["library"] }>({ term: "", videos: [] });
  const searching = q.trim() !== "" && found.term !== q.trim();

  // Titles are searched in the database (row-level security: only this user's videos).
  useEffect(() => {
    if (!open || !term) return;
    let stale = false;
    createClient()
      .from("usage")
      .select("videos!inner(video_id,title)")
      .ilike("videos.title", `%${term.replace(/[\\%_]/g, "\\$&")}%`)
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (stale) return;
        const rows = (data ?? []) as unknown as { videos: { video_id: string; title: string } }[];
        setFound({ term, videos: rows.map((r) => ({ videoId: r.videos.video_id, title: r.videos.title })) });
        setActive(0);
      });
    return () => { stale = true; };
  }, [open, term]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const pages = [
      { key: "p-new", label: "New video", hint: "Page", href: "/new", icon: Plus },
      { key: "p-lib", label: "Library", hint: "Page", href: "/library", icon: FolderOpen },
      { key: "p-exp", label: "Exports", hint: "Page", href: "/exports", icon: Download },
      { key: "p-set", label: "Settings", hint: "Page", href: "/settings", icon: Settings },
    ].filter((p) => !needle || p.label.toLowerCase().includes(needle));
    // While the next search is on its way, keep the last matches that still fit what's typed.
    const videos = (needle ? [...found.videos, ...(searching ? library : [])] : library)
      .filter((v, i, all) => all.findIndex((o) => o.videoId === v.videoId) === i)
      .filter((v) => !needle || v.title.toLowerCase().includes(needle))
      .slice(0, 8)
      .map((v) => ({ key: v.videoId, label: v.title, hint: "Video", href: `/video/${v.videoId}`, icon: Film }));
    return [...videos, ...pages];
  }, [q, library, found, searching]);

  useEffect(() => {
    if (open) { setQ(""); setActive(0); setFound({ term: "", videos: [] }); }
  }, [open]);

  const go = useCallback((href: string) => { onClose(); router.push(href); }, [onClose, router]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active].href); }
  }

  return (
    <Modal open={open} onClose={onClose} label="Search" position="top" className="max-w-xl overflow-hidden">
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="size-4 text-muted-foreground" aria-hidden />
        <input
          data-autofocus
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); }}
          onKeyDown={onKey}
          placeholder="Search videos and pages…"
          aria-label="Search videos and pages"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-results"
          aria-activedescendant={results[active] ? `cmd-${results[active].key}` : undefined}
          className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">Esc</kbd>
      </div>
      <ul id="cmd-results" role="listbox" className="scroll-thin max-h-[50vh] overflow-y-auto p-2">
        {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{searching ? "Searching…" : `No matches for “${q}”.`}</li>}
        {results.map((r, i) => (
          <li key={r.key} id={`cmd-${r.key}`} role="option" aria-selected={i === active}>
            <button
              type="button"
              tabIndex={-1}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(r.href)}
              className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm", i === active ? "bg-accent text-accent-foreground" : "hover:bg-muted")}
            >
              <r.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              <span className="text-xs text-muted-foreground">{r.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function Notifications({ items }: { items: ShellNotification[] }) {
  const urgent = items.some((n) => n.tone === "warning");
  return (
    <Menu
      triggerLabel={`Notifications${urgent ? " (needs attention)" : ""}`}
      triggerClassName="relative flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      trigger={
        <>
          <Bell className="size-5" aria-hidden />
          {urgent && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-destructive ring-2 ring-background" />}
        </>
      }
      className="[&>div]:w-80 [&>div]:max-w-[calc(100vw-2rem)]"
      items={[
        { type: "label", label: "Notifications" },
        ...(items.length
          ? items.map((n) => ({
              label: n.title,
              icon: n.tone === "warning" ? <Zap className="!text-warning" /> : <Sparkles className="!text-primary" />,
              href: n.href ?? "/dashboard",
            }))
          : [{ label: "You're all caught up", disabled: true, icon: <Bell /> }]),
      ]}
    />
  );
}

function Shell(props: ShellProps) {
  const { user, plan, credits, creditTotal, renewal, library, notifications, children } = props;
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const closeSearch = useCallback(() => setSearch(false), []);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { setCollapsed(localStorage.getItem("youtube-bot.sidebar") === "collapsed"); } catch { /* storage blocked */ }
  }, []);
  const toggle = () => {
    setCollapsed((c) => {
      try { localStorage.setItem("youtube-bot.sidebar", c ? "open" : "collapsed"); } catch { /* storage blocked */ }
      return !c;
    });
  };
  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
      if (e.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.querySelector<HTMLElement>("a")?.focus();
    return () => { document.body.style.overflow = prev; };
  }, [drawer]);

  const usage = { plan, credits, creditTotal, renewal };
  const signOut = async () => {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <ToastProvider>
      <a href="#main" className="sr-only z-[80] rounded-md bg-card px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div className="flex min-h-dvh">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 border-r bg-sidebar transition-[width] duration-200 lg:block",
            collapsed ? "w-[72px]" : "w-[264px]"
          )}
        >
          <SidebarBody collapsed={collapsed} usage={usage} user={user} />
        </aside>

        {/* Mobile drawer */}
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-foreground/40 animate-in fade-in duration-150" onClick={() => setDrawer(false)} aria-hidden />
            <div ref={drawerRef} role="dialog" aria-modal="true" aria-label="Navigation" className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-sidebar shadow-[var(--shadow-pop)] animate-in slide-in-from-left duration-200">
              <button type="button" onClick={() => setDrawer(false)} className="absolute right-2 top-3 z-10 rounded-lg p-2 text-muted-foreground hover:bg-muted" aria-label="Close menu">
                <X className="size-5" />
              </button>
              <SidebarBody collapsed={false} usage={usage} user={user} onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:gap-3 sm:px-5">
            <button type="button" onClick={() => setDrawer(true)} className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted lg:hidden" aria-label="Open menu">
              <MenuIcon className="size-5" />
            </button>
            <button
              type="button"
              onClick={toggle}
              className="hidden size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-pressed={collapsed}
            >
              {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
            </button>
            <Link href="/dashboard" className="flex items-center gap-1.5 font-bold lg:hidden" aria-label="youtube-bot home"><LogoMark className="size-6 text-primary" /></Link>
            <Breadcrumbs />

            <button
              type="button"
              onClick={() => setSearch(true)}
              className="mx-auto flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border bg-card px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:border-ring/50 max-md:ml-auto max-md:w-10 max-md:max-w-none max-md:justify-center max-md:border-0 max-md:bg-transparent max-md:px-0 max-md:shadow-none"
              aria-label="Search videos and pages"
              aria-keyshortcuts="Control+K Meta+K"
            >
              <Search className="size-4 shrink-0" aria-hidden />
              <span className="hidden flex-1 truncate text-left md:inline">Search videos, notes and conversations…</span>
              <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 text-[11px] md:inline">Ctrl K</kbd>
            </button>

            <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
              <Link
                href={PAYMENTS_ENABLED && plan === "free" ? "/pricing" : "/settings"}
                className="flex h-10 items-center gap-1.5 rounded-xl border bg-card px-3 text-sm font-semibold shadow-xs transition-colors hover:bg-muted"
                aria-label={`${credits} credits left`}
              >
                <Zap className="size-4 text-primary" aria-hidden />
                <span className="tabular-nums">{credits}</span>
                <span className="hidden sm:inline">{credits === 1 ? "credit" : "credits"}</span>
              </Link>
              <Notifications items={notifications} />
              <Menu
                triggerLabel="Account menu"
                triggerClassName="flex size-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground transition-shadow hover:ring-2 hover:ring-ring/30"
                trigger={user.name.charAt(0).toUpperCase()}
                items={[
                  { type: "label", label: user.email },
                  { label: "Settings", href: "/settings", icon: <Settings /> },
                  { label: plan === "free" ? "Plans & pricing" : "Manage plan", href: "/pricing", icon: <CreditCard /> },
                  { label: "Help & support", href: `mailto:${SUPPORT_EMAIL}`, external: true, icon: <HelpCircle /> },
                  { type: "separator" },
                  { label: "Sign out", onSelect: signOut, icon: <LogOut />, danger: true },
                ]}
              />
            </div>
          </header>
          <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
      <CommandPalette open={search} onClose={closeSearch} library={library} />
    </ToastProvider>
  );
}

export function AppShell(props: ShellProps) {
  return <Shell {...props} />;
}
