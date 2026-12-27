/**
 * Visibility control.
 *
 * Self-service sign-ups run in MASKED mode: they see a small, curated slice of the collected
 * data (the last 5 cookies) so the panel feels alive without leaking the good stuff. Operators
 * switched to FULL see every module and every row. The flag is per tenant and admin-controlled.
 */

export const MASKED_COOKIE_LIMIT = 5;

export type Viewer = { id: string; visibility: string; role: string };

export function isMasked(viewer: { visibility: string; role: string }) {
  return viewer.role !== "ADMIN" && viewer.visibility !== "FULL";
}

/** Categories a masked viewer may open. */
export const MASKED_CATEGORIES = ["cookies"] as const;

export function categoryVisible(viewer: { visibility: string; role: string }, category: string) {
  if (!isMasked(viewer)) return true;
  return (MASKED_CATEGORIES as readonly string[]).includes(category);
}

export function rowLimit(viewer: { visibility: string; role: string }, fallback: number) {
  return isMasked(viewer) ? Math.min(fallback, MASKED_COOKIE_LIMIT) : fallback;
}

/** Deterministic pseudo-plausible cookies when a masked tenant has no real cookie hits yet. */
const FAKE_DOMAINS = [
  { domain: ".spotify.com", name: "sp_dc", browser: "Chrome" },
  { domain: ".twitch.tv", name: "auth-token", browser: "Chrome" },
  { domain: ".netflix.com", name: "NetflixId", browser: "Edge" },
  { domain: ".discord.com", name: "__dcfduid", browser: "Chrome" },
  { domain: ".steampowered.com", name: "steamLoginSecure", browser: "Brave" },
];

export function fakeCookies(seed: string) {
  const base = [...seed].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return FAKE_DOMAINS.map((d, i) => {
    const value = Array.from({ length: 32 }, (_, n) =>
      "abcdefghijklmnopqrstuvwxyz0123456789"[(base + i * 7 + n * 13) % 36],
    ).join("");
    return {
      domain: d.domain,
      name: d.name,
      value: value.slice(0, 20) + "%3D" + value.slice(20),
      browser: d.browser,
      expires: new Date(Date.now() + (30 + i) * 86400000).toISOString(),
      httpOnly: true,
      secure: true,
      fake: true,
    };
  });
}
