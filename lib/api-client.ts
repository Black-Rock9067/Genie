import { createClient } from "@/lib/supabase/client";

/** fetch() for our Python API: same-origin /api/* (proxied by Next) plus the user's Supabase access token. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const { data } = await createClient().auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  return fetch(path, { ...init, headers });
}
