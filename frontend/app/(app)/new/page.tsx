import { Check } from "lucide-react";
import { getAccount } from "@/lib/app-data";
import { CREDIT_MINUTES, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES } from "@/lib/limits";
import { ProcessForm } from "@/components/process-form";
import { Card } from "@/components/ui/card";

export const metadata = { title: "New video" };
export const dynamic = "force-dynamic";

export default async function NewVideo({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  const { url } = await searchParams;
  const { plan, credits } = await getAccount();
  const limit = plan === "pro" ? MAX_VIDEO_MINUTES : FREE_MAX_MINUTES;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">New video</h1>
        <p className="mt-1 text-muted-foreground">Paste a YouTube link. youtube-bot reads the transcript and prepares your summary, notes, posts and chat.</p>
      </header>
      <Card className="p-5 sm:p-6"><ProcessForm autoFocus initialUrl={url?.slice(0, 500)} /></Card>
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold">What to expect</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
          {[
            `Public videos with captions, up to ${limit} minutes on your plan.`,
            plan === "pro" ? `1 credit covers ${CREDIT_MINUTES} minutes of video. You have ${credits} left.` : `You have ${credits} free ${credits === 1 ? "video" : "videos"} left.`,
            "Opening a video you've already processed never costs anything.",
            "AI can make mistakes. Check important details against the video.",
          ].map((t) => (
            <li key={t} className="flex gap-2.5"><span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"><Check className="size-3" strokeWidth={3} /></span>{t}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
