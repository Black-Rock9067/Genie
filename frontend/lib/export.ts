import { createClient } from "@/lib/supabase/client";

export const OUTPUT_LABELS = { summary: "Summary", notes: "Study notes", post: "LinkedIn post", blog: "Blog post", image: "Image post" } as const;
export type OutputType = keyof typeof OUTPUT_LABELS;

export type ImagePost = { image_url: string; caption: string };

/** Image-post outputs are stored as JSON text: { image_url, caption }. */
export function parseImagePost(content: string): ImagePost | null {
  try {
    const v = JSON.parse(content);
    return typeof v?.image_url === "string" && typeof v?.caption === "string" ? v : null;
  } catch {
    return null;
  }
}

export function download(filename: string, text: string, mime = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slug(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "youtube-bot-export";
}

/** Reads every saved output for a video (row-level security: only the user's own) and builds one Markdown document. */
export async function buildVideoMarkdown(videoId: string, title: string): Promise<string | null> {
  const { data, error } = await createClient().from("outputs").select("type,content").eq("video_id", videoId);
  if (error) throw new Error("Could not load this video's content.");
  const byType = new Map((data ?? []).map((o) => [o.type as OutputType, o.content as string]));
  if (byType.size === 0) return null;
  const parts = [`# ${title}`, `Source: https://www.youtube.com/watch?v=${videoId}`];
  for (const t of Object.keys(OUTPUT_LABELS) as OutputType[]) {
    const body = byType.get(t);
    if (!body) continue;
    const img = t === "image" ? parseImagePost(body) : null;
    parts.push(`## ${OUTPUT_LABELS[t]}\n\n${img ? `![Image post](${img.image_url})\n\n${img.caption}` : body}`);
  }
  return parts.join("\n\n") + "\n";
}
