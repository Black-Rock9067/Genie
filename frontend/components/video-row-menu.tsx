"use client";
import { Copy, ExternalLink, MoreHorizontal, Play } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { useToast } from "@/components/ui/toast";

/** The "…" menu on a video: open it, watch the original, or copy its youtube-bot link. */
export function VideoRowMenu({ videoId, title }: { videoId: string; title: string }) {
  const toast = useToast();
  return (
    <Menu
      triggerLabel={`More actions for ${title}`}
      triggerClassName="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      trigger={<MoreHorizontal className="size-5" aria-hidden />}
      items={[
        { label: "Open analysis", href: `/video/${videoId}`, icon: <Play /> },
        { label: "Watch on YouTube", href: `https://www.youtube.com/watch?v=${videoId}`, external: true, icon: <ExternalLink /> },
        {
          label: "Copy link",
          icon: <Copy />,
          onSelect: async () => {
            try { await navigator.clipboard.writeText(`${window.location.origin}/video/${videoId}`); toast.success("Link copied."); }
            catch { toast.error("Couldn't access the clipboard."); }
          },
        },
      ]}
    />
  );
}
