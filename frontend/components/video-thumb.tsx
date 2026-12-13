import { cn } from "@/lib/utils";

/** YouTube's own thumbnail for the video (public image; no API call, no credit). */
export function VideoThumb({ videoId, className, children }: { videoId: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("thumb-sheen relative overflow-hidden bg-gradient-to-br from-slate-700 to-slate-950", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`}
        alt=""
        loading="lazy"
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {children}
    </div>
  );
}
