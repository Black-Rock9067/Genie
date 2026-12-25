"use client";
import { apiFetch } from "@/lib/api-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy, Download, FileText, ImageDown, Pencil, Printer, RefreshCw, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { FormattedText } from "@/components/formatted-text";
import { download, OUTPUT_LABELS, parseImagePost, slug, type OutputType } from "@/lib/export";

const HINTS: Record<OutputType, string> = {
  summary: "youtube-bot is writing the summary…",
  notes: "youtube-bot is organising study notes…",
  post: "youtube-bot is drafting a LinkedIn post…",
  blog: "youtube-bot is drafting a blog post…",
  image: "youtube-bot is painting an image post — this can take up to a minute…",
};

async function toPng(image: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(image);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not convert the image."))), "image/png"));
}

async function downloadImage(url: string) {
  const stored = await (await fetch(url)).blob();
  const blob = stored.type === "image/png" ? stored : await toPng(stored); // posting sites may reject WebP
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = "youtube-bot-image-post.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function OutputPanel({
  videoId, title, type, content, onContent,
}: {
  videoId: string;
  title: string;
  type: OutputType;
  content: string | null;
  onContent: (type: OutputType, value: string) => void;
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const started = useRef(false);

  const generate = useCallback(
    async (regenerate = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ videoId, type, regenerate }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          const msg = json?.error?.message ?? "Something went wrong. Please try again.";
          setError(msg);
          if (regenerate) toast.error(msg);
        } else {
          onContent(type, json.content);
          if (regenerate) toast.success(`${OUTPUT_LABELS[type]} regenerated.`);
        }
      } catch {
        const msg = "Network problem. Check your connection and try again.";
        setError(msg);
        if (regenerate) toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [videoId, type, onContent, toast]
  );

  useEffect(() => {
    if (content === null && !started.current) {
      started.current = true;
      void generate();
    }
  }, [content, generate]);

  async function save() {
    const edited = draft.trim();
    if (!edited) { toast.error("Content can't be empty."); return; }
    setSaving(true);
    try {
      const res = await apiFetch("/api/output/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, type, content: type === "image" ? JSON.stringify({ caption: edited }) : edited }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) toast.error(json?.error?.message ?? "Could not save your changes.");
      else {
        onContent(type, json.content);
        setEditing(false);
        toast.success("Changes saved.");
      }
    } catch {
      toast.error("Network problem. Your edits are still here; try saving again.");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't access the clipboard. Select the text and copy it manually.");
    }
  }

  const label = OUTPUT_LABELS[type];
  const imagePost = type === "image" && content ? parseImagePost(content) : null;
  const text = imagePost ? imagePost.caption : content;

  if (content === null) {
    if (error)
      return (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive-soft p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-destructive"><AlertCircle className="size-4" aria-hidden /> {error}</p>
          <Button variant="outline" size="sm" loading={loading} onClick={() => generate()}>Try again</Button>
        </div>
      );
    return (
      <div className="space-y-3 rounded-xl border bg-card p-6" role="status" aria-live="polite">
        <p className="text-sm font-medium text-primary">{HINTS[type]}</p>
        {[92, 100, 78, 88, 60].map((w) => <Skeleton key={w} className="h-3.5" style={{ width: `${w}%` }} />)}
      </div>
    );
  }

  return (
    <section className="space-y-4" aria-label={label}>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><FileText className="size-5 text-primary" aria-hidden /> {label}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {editing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditing(false)} disabled={saving}><X /> Cancel</Button>
              <Button size="sm" onClick={save} loading={saving}>{!saving && <Save />} Save</Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={copy}>{copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}</Button>
              <Menu
                triggerLabel={`Export ${label}`}
                triggerClassName="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm font-medium shadow-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                trigger={<><Download className="size-4" aria-hidden /> Export</>}
                items={[
                  ...(imagePost ? [{ label: "Image (.png)", icon: <ImageDown />, onSelect: () => void downloadImage(imagePost.image_url) }] : []),
                  { label: "Markdown (.md)", icon: <FileText />, onSelect: () => { download(`${slug(title)}-${type}.md`, `# ${title}\n\n## ${label}\n\n${imagePost ? `![Image post](${imagePost.image_url})\n\n${text}` : content}\n`); toast.success("Markdown file downloaded."); } },
                  { label: "Plain text (.txt)", icon: <FileText />, onSelect: () => { download(`${slug(title)}-${type}.txt`, text ?? "", "text/plain"); toast.success("Text file downloaded."); } },
                  { label: "PDF (print)", icon: <Printer />, onSelect: () => window.print() },
                ]}
              />
              <Button variant="outline" size="sm" onClick={() => setConfirm(true)} loading={loading} disabled={loading}>{!loading && <RefreshCw />} Regenerate</Button>
              <Button size="sm" onClick={() => { setDraft(text ?? ""); setEditing(true); }}><Pencil /> Edit</Button>
            </>
          )}
        </div>
      </div>

      {editing ? (
        <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-[360px] font-[inherit]" aria-label={type === "image" ? "Edit caption" : `Edit ${label}`} autoFocus />
      ) : (
        <article className="print-area rounded-xl border bg-card p-5 shadow-[var(--shadow-card)] sm:p-7">
          <h1 className="mb-4 hidden text-xl font-bold print:block">{title} — {label}</h1>
          {imagePost && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imagePost.image_url} loading="lazy" decoding="async" alt={`Generated image for ${title}`} className="mb-5 aspect-square w-full max-w-md rounded-xl border object-cover" />
          )}
          <FormattedText text={text ?? ""} />
        </article>
      )}
      {error && !editing && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <Modal open={confirm} onClose={() => setConfirm(false)} label={`Regenerate ${label}`} className="max-w-md">
        <div className="space-y-4 p-6">
          <h2 className="text-lg font-semibold">Regenerate {label.toLowerCase()}?</h2>
          <p className="text-sm text-muted-foreground">This writes a fresh version from the transcript and replaces the current one, including any edits you saved. It doesn&apos;t use a credit.</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep current</Button>
            <Button data-autofocus onClick={() => { setConfirm(false); void generate(true); }}>Regenerate</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
