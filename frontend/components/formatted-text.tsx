import { cn } from "@/lib/utils";

type Block = { kind: "h"; text: string } | { kind: "p"; text: string } | { kind: "ul"; items: string[] };

/** youtube-bot's outputs are plain text ("-" bullets, CAPS headings). This renders them with real structure. */
export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    if (bullet) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(bullet[1]);
      else blocks.push({ kind: "ul", items: [bullet[1]] });
    } else if (/[A-Z]{3}/.test(line) && line === line.toUpperCase() && line.length <= 70 && !/[.!?]$/.test(line)) {
      blocks.push({ kind: "h", text: line.replace(/:$/, "") });
    } else {
      blocks.push({ kind: "p", text: line });
    }
  }
  return blocks;
}

export function FormattedText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-3 text-[15px] leading-7 text-foreground/90", className)}>
      {parseBlocks(text).map((b, i) =>
        b.kind === "h" ? (
          <h3 key={i} className="pt-3 text-xs font-semibold uppercase tracking-wider text-primary first:pt-0">{b.text}</h3>
        ) : b.kind === "ul" ? (
          <ul key={i} className="space-y-2">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-2.5">
                <span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-primary/70" aria-hidden />
                <span>{it}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.text}</p>
        )
      )}
    </div>
  );
}
