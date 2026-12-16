// Launch Display: opens an independent display client — a separate page on the same origin that joins the
// mission over BroadcastChannel (and the local relay, when one is configured) and renders on its own.
import type { ProfileId } from "@/lib/orbital-projection/engine/viewports";

export function displayUrl(profile: ProfileId, relay?: string | null) {
  const u = new URL(window.location.href);
  u.hash = "";
  u.search = "";
  u.searchParams.set("client", "display");
  u.searchParams.set("profile", profile);
  if (relay) u.searchParams.set("relay", relay);
  return u.toString();
}

/** Open a display window; returns false when the browser blocked the pop-up. */
export function openDisplay(profile: ProfileId, relay?: string | null) {
  const w = window.open(displayUrl(profile, relay), `op-display-${profile}-${Date.now().toString(36)}`, "popup,width=1280,height=720");
  return !!w;
}
