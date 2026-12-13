import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/plan";
import { AppHeader } from "@/components/app-header";
import { OutputPanel } from "@/components/output-panel";
import { ChatPanel } from "@/components/chat-panel";
import { VideoThumb } from "@/components/video-thumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const tab =
  "rounded-xl px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md data-[state=active]:shadow-primary/30";

export const dynamic = "force-dynamic";

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) notFound();
  const user = await requireUser();
  const supabase = await createClient(); // RLS: only visible if this user processed the video

  const [{ plan, credits }, { data: video }, { data: outputs }, { data: chats }] = await Promise.all([
    getProfile(user.id),
    supabase.from("videos").select("video_id,title,duration_seconds").eq("video_id", id).maybeSingle(),
    supabase.from("outputs").select("type,content").eq("video_id", id),
    supabase.from("chats").select("role,content").eq("video_id", id).order("created_at", { ascending: true }).limit(100),
  ]);
  if (!video) notFound();
  const byType = Object.fromEntries((outputs ?? []).map((o) => [o.type, o.content])) as Record<string, string>;

  return (
    <>
      <AppHeader plan={plan} credits={credits} email={user.email ?? undefined} />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">← Back to library</Link>
        <div className="flex items-center gap-4">
          <VideoThumb videoId={video.video_id} className="hidden aspect-video w-36 shrink-0 rounded-xl sm:block" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">{video.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {Math.max(1, Math.round(video.duration_seconds / 60))} min ·{" "}
              <a href={`https://www.youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noreferrer" className="font-medium text-primary">
                Watch on YouTube
              </a>
            </p>
          </div>
        </div>
        <Tabs defaultValue="summary">
          <TabsList className="h-auto w-full gap-1 rounded-2xl border bg-card p-1 sm:inline-flex sm:w-auto">
            <TabsTrigger value="summary" className={tab}>Summary</TabsTrigger>
            <TabsTrigger value="notes" className={tab}>Notes</TabsTrigger>
            <TabsTrigger value="post" className={tab}>Post</TabsTrigger>
            <TabsTrigger value="chat" className={tab}>Chat</TabsTrigger>
          </TabsList>
          {(["summary", "notes", "post"] as const).map((t) => (
            <TabsContent key={t} value={t}>
              <OutputPanel videoId={video.video_id} type={t} initial={byType[t]} />
            </TabsContent>
          ))}
          <TabsContent value="chat">
            <ChatPanel videoId={video.video_id} initial={(chats ?? []) as { role: "user" | "assistant"; content: string }[]} />
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}
