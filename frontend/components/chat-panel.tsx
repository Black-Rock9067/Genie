"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowUp, Check, Copy, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/logo";
import { useToast } from "@/components/ui/toast";
import { FormattedText } from "@/components/formatted-text";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };
const SUGGESTIONS = ["What are the 3 main ideas?", "Give me a short quiz", "Explain it simply", "What are the key steps?"];

export function ChatPanel({ videoId, initial }: { videoId: string; initial: Msg[] }) {
  const toast = useToast();
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setError(null);
    setInput("");
    setMessages((m) => [...m, { role: "user", content: q }]);
    setLoading(true);
    try {
      const res = await apiFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, message: q }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong. Please try again.");
        setMessages((m) => m.slice(0, -1));
        setInput(q);
      } else {
        setMessages((m) => [...m, { role: "assistant", content: json.answer }]);
      }
    } catch {
      setError("Network problem. Check your connection and try again.");
      setMessages((m) => m.slice(0, -1));
      setInput(q);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <section className="flex flex-col gap-3" aria-label="AI chat">
      <div className="rounded-xl border bg-card shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3 border-b px-5 py-3.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary"><LogoMark className="size-5" /></span>
          <div>
            <h2 className="text-sm font-semibold">AI chat</h2>
            <p className="text-xs text-muted-foreground">Answers come only from this video&apos;s transcript.</p>
          </div>
        </div>
        <div className="scroll-thin max-h-[52dvh] min-h-56 space-y-4 overflow-y-auto p-5" aria-live="polite">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Sparkles className="size-4 text-primary" aria-hidden /> Ask anything about this video, or start with one of these:</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((q) => (
                  <button key={q} type="button" onClick={() => void ask(q)} className="rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent">{q}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-[15px] text-accent-foreground">{m.content}</p>
              </div>
            ) : (
              <div key={i} className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-primary"><LogoMark className="size-4" /></span>
                <div className="min-w-0 max-w-[90%] space-y-1.5">
                  <FormattedText text={m.content} />
                  <button
                    type="button"
                    onClick={async () => {
                      try { await navigator.clipboard.writeText(m.content); setCopied(i); setTimeout(() => setCopied(null), 1500); }
                      catch { toast.error("Couldn't access the clipboard."); }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {copied === i ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied === i ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            )
          )}
          {loading && (
            <div className="flex items-center gap-3" role="status">
              <span className="flex size-8 items-center justify-center rounded-full bg-accent text-primary"><LogoMark className="size-4" /></span>
              <span className="flex gap-1" aria-label="Thinking">
                {[0, 1, 2].map((d) => <span key={d} className="size-2 animate-bounce rounded-full bg-primary/50" style={{ animationDelay: `${d * 120}ms` }} />)}
              </span>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>
      {error && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="size-4" aria-hidden /> {error}</p>}
      <form onSubmit={(e) => { e.preventDefault(); void ask(input); }} className="flex items-end gap-2 rounded-xl border bg-card p-2 shadow-[var(--shadow-card)] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={1000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(input); } }}
          placeholder="Ask a question about this video…"
          aria-label="Ask a question about this video"
          className={cn("max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] outline-none placeholder:text-muted-foreground")}
        />
        <Button type="submit" size="icon" loading={loading} disabled={!input.trim()} aria-label="Send">
          {!loading && <ArrowUp />}
        </Button>
      </form>
    </section>
  );
}
