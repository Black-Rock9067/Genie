import { notFound } from "next/navigation";
import { getUser } from "@/lib/app-data";
import { createClient } from "@/lib/supabase/server";
import { VideoWorkspace } from "@/components/video-workspace";
import type { OutputType } from "@/lib/export";

export const dynamic = "force-dynamic";
export const metadata = { title: "Video analysis" };

export default async function VideoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) notFound();
  await getUser();
  const supabase = await createClient(); // RLS: only visible if this user processed the video

  const [{ data: video }, { data: outputs }, { data: chats }] = await Promise.all([
    supabase.from("videos").select("video_id,title,duration_seconds").eq("video_id", id).maybeSingle(),
    supabase.from("outputs").select("type,content").eq("video_id", id),
    supabase.from("chats").select("role,content").eq("video_id", id).order("created_at", { ascending: true }).limit(100),
  ]);
  if (!video) notFound();
  const byType = Object.fromEntries((outputs ?? []).map((o) => [o.type, o.content])) as Partial<Record<OutputType, string>>;

  return (
    <VideoWorkspace
      key={video.video_id}
      videoId={video.video_id}
      title={video.title}
      durationSeconds={video.duration_seconds}
      initialOutputs={byType}
      initialChat={(chats ?? []) as { role: "user" | "assistant"; content: string }[]}
      initialTab={tab ?? "summary"}
    />
  );
}
