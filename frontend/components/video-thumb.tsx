"use client";
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

/** YouTube's own thumbnail for the video (public image; no API call, no credit). WebP, with JPEG as backup. */
export function VideoThumb({ videoId, className, children }: { videoId: string; className?: string; children?: React.ReactNode }) {
  const [noWebp, setNoWebp] = useState<string | null>(null);
  const jpeg = noWebp === videoId;

  // A missing thumbnail is a 120px grey placeholder (or an error). Also checks images that loaded before hydration.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0 && img.naturalWidth <= 120) setNoWebp(videoId);
  }, [videoId]);

  return (
    <div className={cn("thumb-sheen relative overflow-hidden bg-gradient-to-br from-slate-700 to-slate-950", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={check}
        src={jpeg ? `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` : `https://i.ytimg.com/vi_webp/${videoId}/mqdefault.webp`}
        alt=""
        loading="lazy"
        onLoad={(e) => check(e.currentTarget)}
        onError={() => setNoWebp(videoId)}
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {children}
    </div>
  );
}
