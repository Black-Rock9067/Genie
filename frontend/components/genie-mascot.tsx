import { cn } from "@/lib/utils";

/** Friendly genie mascot (pure SVG). Decorative only. */
export function GenieMascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 220" className={cn("genie-float", className)} aria-hidden>
      <defs>
        <linearGradient id="genie-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d3be8" />
        </linearGradient>
        <linearGradient id="genie-lamp" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path className="genie-twinkle" d="M30 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fcd34d" />
      <path className="genie-twinkle genie-twinkle-2" d="M170 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#f9a8d4" />
      <path d="M100 200c-30-8-34-30-14-46 18-14 8-32-6-42h40c-14 10-24 28-6 42 20 16 16 38-14 46z" fill="url(#genie-body)" opacity=".9" />
      <circle cx="100" cy="72" r="46" fill="url(#genie-body)" />
      <path d="M62 40c8-24 68-24 76 0-14-8-62-8-76 0z" fill="#4c1d95" />
      <circle cx="100" cy="22" r="7" fill="#fcd34d" />
      <ellipse cx="84" cy="74" rx="8" ry="10" fill="#fff" />
      <ellipse cx="116" cy="74" rx="8" ry="10" fill="#fff" />
      <circle cx="86" cy="76" r="4.5" fill="#1d1a2e" />
      <circle cx="118" cy="76" r="4.5" fill="#1d1a2e" />
      <circle cx="70" cy="90" r="7" fill="#f472b6" opacity=".55" />
      <circle cx="130" cy="90" r="7" fill="#f472b6" opacity=".55" />
      <path d="M88 94q12 12 24 0" stroke="#1d1a2e" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M40 140h50q10 0 14 10l-8 20q-4 10-14 10H52q-14 0-18-14z" fill="url(#genie-lamp)" />
      <path d="M34 146q-12-2-10 8" stroke="#f59e0b" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
