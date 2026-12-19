"use client";
import { useSyncExternalStore } from "react";

/**
 * Cookie / storage consent.
 *
 * Genie sets NO analytics, advertising or tracking cookies. What exists:
 *  - essential: the sign-in session cookie (always on, cannot be switched off)
 *  - preferences: remembers UI choices on this device, e.g. the collapsed sidebar
 *  - media: loads YouTube's embedded player (youtube-nocookie.com) when you press play
 * Nothing optional is used until the visitor says yes, and "Reject" is as easy as "Accept".
 */
export type Consent = { preferences: boolean; media: boolean };
export type Decision = Consent & { decidedAt: string; version: number };

const KEY = "genie.consent";
const VERSION = 1;
const EVENT = "genie:consent";
const OPEN_EVENT = "genie:consent-open";

// useSyncExternalStore needs a stable snapshot, so cache the parsed value by its raw string.
let cachedRaw: string | null = null;
let cachedValue: Decision | null = null;

function read(): Decision | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked: treat as undecided */ }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    const v = raw ? (JSON.parse(raw) as Decision) : null;
    cachedValue = v && v.version === VERSION && typeof v.preferences === "boolean" && typeof v.media === "boolean" ? v : null;
  } catch {
    cachedValue = null;
  }
  return cachedValue;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
}

/** The saved decision, `null` if the visitor has not chosen yet, `undefined` while rendering on the server. */
export function useConsent(): Decision | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

export function saveConsent(c: Consent) {
  const decision: Decision = { ...c, decidedAt: new Date().toISOString(), version: VERSION };
  try { localStorage.setItem(KEY, JSON.stringify(decision)); } catch { /* storage blocked: choice lasts until reload */ }
  if (!c.preferences) { try { localStorage.removeItem("genie.sidebar"); } catch { /* ignore */ } }
  window.dispatchEvent(new Event(EVENT));
}

/** Re-opens the banner so a visitor can change their mind (footer "Cookie settings" link). */
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}
export const CONSENT_OPEN_EVENT = OPEN_EVENT;

/** Non-hook read for event handlers. */
export function hasConsent(kind: keyof Consent): boolean {
  return read()?.[kind] === true;
}
