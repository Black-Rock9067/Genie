"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type MenuItem =
  | { type?: "item"; label: string; icon?: React.ReactNode; onSelect?: () => void; href?: string; external?: boolean; danger?: boolean; disabled?: boolean }
  | { type: "separator" }
  | { type: "label"; label: string };

/** Accessible dropdown: opens on click, closes on Escape / outside click / selection, arrow-key navigation. */
export function Menu({
  trigger,
  items,
  align = "end",
  className,
  triggerLabel,
  triggerClassName,
}: {
  trigger: React.ReactNode;
  items: MenuItem[];
  align?: "start" | "end";
  className?: string;
  triggerLabel: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    wrap.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function onMenuKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const els = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);
    const i = els.indexOf(document.activeElement as HTMLElement);
    els[(i + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
  }

  const itemClass = (danger?: boolean, disabled?: boolean) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm outline-none transition-colors [&_svg]:size-4 [&_svg]:text-muted-foreground",
      danger ? "text-destructive hover:bg-destructive-soft focus:bg-destructive-soft [&_svg]:text-destructive" : "hover:bg-muted focus:bg-muted",
      disabled && "pointer-events-none opacity-50"
    );

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={triggerLabel}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          onKeyDown={onMenuKey}
          className={cn(
            "absolute top-full z-50 mt-2 min-w-52 rounded-xl border bg-card p-1.5 shadow-[var(--shadow-pop)] animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150",
            align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left"
          )}
        >
          {items.map((it, i) => {
            if (it.type === "separator") return <div key={i} role="separator" className="my-1 h-px bg-border" />;
            if (it.type === "label")
              return (
                <p key={i} className="truncate px-2.5 py-1.5 text-xs text-muted-foreground">
                  {it.label}
                </p>
              );
            const content = (
              <>
                {it.icon}
                {it.label}
              </>
            );
            if (it.href)
              return it.external ? (
                <a key={i} role="menuitem" href={it.href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className={itemClass(it.danger, it.disabled)}>
                  {content}
                </a>
              ) : (
                <Link key={i} role="menuitem" href={it.href} onClick={() => setOpen(false)} className={itemClass(it.danger, it.disabled)}>
                  {content}
                </Link>
              );
            return (
              <button
                key={i}
                type="button"
                role="menuitem"
                aria-disabled={it.disabled || undefined}
                onClick={() => {
                  setOpen(false);
                  it.onSelect?.();
                }}
                className={itemClass(it.danger, it.disabled)}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
