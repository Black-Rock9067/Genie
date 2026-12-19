"use client";
import { openConsentSettings } from "@/lib/consent";

/** Footer link that re-opens the consent choices (withdrawing consent must be as easy as giving it). */
export function CookieSettingsButton({ className }: { className?: string }) {
  return <button type="button" onClick={openConsentSettings} className={className}>Cookie settings</button>;
}
