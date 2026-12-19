"use client";
import { Linkedin } from "@/components/icons";
import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ExternalLink, FileText, MessageSquare, Play, PenLine, Image as ImageIcon, ScrollText, Library, BookOpen } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { OutputPanel } from "@/components/output-panel";
import { ChatPanel } from "@/components/chat-panel";
import { TranscriptPanel } from "@/components/transcript-panel";
import { VideoThumb } from "@/components/video-thumb";
import { clock } from "@/lib/format";
import { saveConsent, useConsent } from "@/lib/consent";
import { Button } from "@/components/ui/button";
import { OUTPUT_LABELS, type OutputType } from "@/lib/export";

type Msg = { role: "user" | "assistant"; content: string };
type Props = {
  videoId: string;
  title: string;
  durationSeconds: number;
  initialOutputs: Partial<Record<OutputType, string>>;
  initialChat: Msg[];
  initialTab: string;
};

const TABS = [
  { id: "summary", label: "Summary", icon: FileText },
  { id: "notes", label: "Study notes", icon: BookOpen },
  { id: "post", label: "LinkedIn", icon: Linkedin },
  { id: "blog", label: "Blog post", icon: PenLine },
  { id: "image", label: "Image post", icon: ImageIcon },
  { id: "transcript", label: "Transcript", icon: ScrollText },
  { id: "chat", label: "AI chat", icon: MessageSquare },
] as const;
const OUTPUT_TYPES = Object.keys(OUTPUT_LABELS) as OutputType[];

export function VideoWorkspace({ videoId, title, durationSeconds, initialOutputs, initialChat, initialTab }: Props) {
  const [outputs, setOutputs] = useState<Partial<Record<OutputType, string>>>(initialOutputs);
  const [tab, setTab] = useState(TABS.some((t) => t.id === initialTab) ? initialTab : "summary");
  const [playing, setPlaying] = useState(false);
  const [askPlayer, setAskPlayer] = useState(false);
  const consent = useConsent();
  const setOutput = useCallback((type: OutputType, value: string) => setOutputs((o) => ({ ...o, [type]: value })), []);
  const ready = OUTPUT_TYPES.filter((t) => outputs[t]).length;

  function changeTab(next: string) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Link href="/library" className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground" aria-label="Back to library">
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="min-w-0 text-xl font-bold leading-snug tracking-tight sm:text-2xl">{title}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* Left: video, processing, details */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]">
            <div className="relative aspect-video bg-foreground">
              {playing ? (
                <iframe
                  className="absolute inset-0 size-full"
                  src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
                  title={title}
                  allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : askPlayer && !consent?.media ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card p-4 text-center">
                  <p className="text-sm font-medium">Play the video inside Genie?</p>
                  <p className="max-w-xs text-xs text-muted-foreground">This loads YouTube&apos;s player, which may receive your IP address and set its own cookies. Or watch it on YouTube instead.</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button size="sm" onClick={() => { saveConsent({ preferences: consent?.preferences ?? false, media: true }); setPlaying(true); }}>Load player</Button>
                    <Button size="sm" variant="outline" asChild><a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">Watch on YouTube</a></Button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => (consent?.media ? setPlaying(true) : setAskPlayer(true))} className="group absolute inset-0" aria-label={`Play video: ${title}`}>
                  <VideoThumb videoId={videoId} className="size-full" />
                  <span className="absolute left-1/2 top-1/2 z-10 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-primary shadow-lg transition-transform group-hover:scale-110 group-active:scale-95">
                    <Play className="ml-0.5 size-6 fill-current" />
                  </span>
                  <span className="absolute bottom-2 right-2 z-10 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-medium text-white">{clock(durationSeconds)}</span>
                </button>
              )}
            </div>
            <div className="space-y-2 p-4">
              <p className="line-clamp-2 text-sm font-semibold leading-snug">{title}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span>{clock(durationSeconds)}</span>
                <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  Watch on YouTube <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Library className="size-4 text-primary" aria-hidden /> AI processing</h2>
              <Badge variant={ready === OUTPUT_TYPES.length ? "success" : "brand"}>{ready === OUTPUT_TYPES.length ? "Completed" : `${ready} of ${OUTPUT_TYPES.length} ready`}</Badge>
            </div>
            <ul className="mt-3 space-y-2.5 text-sm">
              <Step done>Transcript extracted <span className="text-muted-foreground">({clock(durationSeconds)})</span></Step>
              {OUTPUT_TYPES.map((t) => (
                <Step key={t} done={!!outputs[t]}>{outputs[t] ? `${OUTPUT_LABELS[t]} generated` : `${OUTPUT_LABELS[t]} · created when you open it`}</Step>
              ))}
            </ul>
          </div>
        </aside>

        {/* Right: tabs */}
        <Tabs value={tab} onValueChange={changeTab} className="min-w-0">
          <TabsList className="-mx-1 px-1" aria-label="Video content">
            {TABS.map(({ id, label, icon: Icon }) => (
              <TabsTrigger key={id} value={id}><Icon aria-hidden /> {label}</TabsTrigger>
            ))}
          </TabsList>
          {OUTPUT_TYPES.map((t) => (
            <TabsContent key={t} value={t}>
              <OutputPanel videoId={videoId} title={title} type={t} content={outputs[t] ?? null} onContent={setOutput} />
            </TabsContent>
          ))}
          <TabsContent value="transcript"><TranscriptPanel videoId={videoId} title={title} /></TabsContent>
          <TabsContent value="chat"><ChatPanel videoId={videoId} initial={initialChat} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      {done ? (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white"><Check className="size-3" strokeWidth={3} /></span>
      ) : (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-input"><span className="sr-only">Not generated yet</span></span>
      )}
      <span className={done ? "" : "text-muted-foreground"}>{children}</span>
    </li>
  );
}
