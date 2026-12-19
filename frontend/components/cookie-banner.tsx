"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CONSENT_OPEN_EVENT, saveConsent, useConsent } from "@/lib/consent";

/** First-visit notice. "Reject" and "Accept" look identical; nothing optional runs before a choice. */
export function CookieBanner() {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);
  const [custom, setCustom] = useState(false);
  const [prefs, setPrefs] = useState(false);
  const [media, setMedia] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const open = () => { setPrefs(consent?.preferences ?? false); setMedia(consent?.media ?? false); setCustom(true); setReopened(true); };
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, [consent]);

  useEffect(() => { if (reopened) headingRef.current?.focus(); }, [reopened]);

  // undefined = still on the server; null = visitor has not chosen yet.
  const visible = consent === null || reopened;
  if (!visible) return null;

  const done = (c: { preferences: boolean; media: boolean }) => { saveConsent(c); setReopened(false); setCustom(false); };

  return (
    <section
      aria-labelledby="cookie-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[calc(100dvh-1.5rem)] max-w-2xl overflow-y-auto rounded-2xl border bg-card p-5 shadow-[var(--shadow-pop)] animate-in fade-in slide-in-from-bottom-2 duration-200 sm:bottom-5"
    >
      <h2 id="cookie-title" ref={headingRef} tabIndex={-1} className="text-base font-semibold outline-none">Your privacy choices</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        We use one essential cookie to keep you signed in. We run no analytics, advertising or tracking. Two optional features need your permission.
        {" "}<Link href="/cookies" className="font-medium text-primary underline underline-offset-2">Cookie Policy</Link>
      </p>
      {custom && (
        <fieldset className="mt-4 space-y-3 text-sm">
          <legend className="sr-only">Choose which optional features to allow</legend>
          <label className="flex items-start gap-3 opacity-70">
            <input type="checkbox" checked disabled className="mt-1 size-4" />
            <span><span className="font-medium">Essential</span><br /><span className="text-muted-foreground">Sign-in session. Always on; the site can&apos;t work without it.</span></span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={prefs} onChange={(e) => setPrefs(e.target.checked)} className="mt-1 size-4" />
            <span><span className="font-medium">Preferences</span><br /><span className="text-muted-foreground">Remembers layout choices on this device, such as the collapsed sidebar.</span></span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={media} onChange={(e) => setMedia(e.target.checked)} className="mt-1 size-4" />
            <span><span className="font-medium">YouTube player</span><br /><span className="text-muted-foreground">Lets the video play inside Genie. YouTube (Google) may receive your IP address and set its own cookies. Off: use &ldquo;Watch on YouTube&rdquo; instead.</span></span>
          </label>
        </fieldset>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="flex-1" onClick={() => done({ preferences: false, media: false })}>Reject optional</Button>
        {custom ? (
          <Button variant="outline" className="flex-1" onClick={() => done({ preferences: prefs, media })}>Save choices</Button>
        ) : (
          <Button variant="outline" className="flex-1" onClick={() => setCustom(true)}>Choose</Button>
        )}
        <Button variant="outline" className="flex-1" onClick={() => done({ preferences: true, media: true })}>Accept all</Button>
      </div>
    </section>
  );
}
