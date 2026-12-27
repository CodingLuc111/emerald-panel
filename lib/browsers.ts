export type BrowserDef = {
  key: string;
  name: string;
  short: string;
  color: string;
  types: { key: string; label: string }[];
};

const BASE_TYPES = [
  { key: "passwords", label: "Passwords" },
  { key: "cookies", label: "Cookies" },
  { key: "cards", label: "Credit cards" },
  { key: "autofill", label: "Autofill" },
  { key: "history", label: "History" },
  { key: "extensions", label: "Extensions" },
];

export const BROWSERS: BrowserDef[] = [
  { key: "chrome", name: "Google Chrome", short: "CH", color: "#4285F4", types: BASE_TYPES },
  { key: "edge", name: "Microsoft Edge", short: "ED", color: "#0EA5E9", types: BASE_TYPES.slice(0, 5) },
  { key: "brave", name: "Brave", short: "BR", color: "#FB542B", types: BASE_TYPES.slice(0, 5) },
  { key: "opera", name: "Opera", short: "OP", color: "#FF1B2D", types: BASE_TYPES.slice(0, 4) },
  { key: "operagx", name: "Opera GX", short: "GX", color: "#FF1B2D", types: BASE_TYPES.slice(0, 4) },
  { key: "firefox", name: "Mozilla Firefox", short: "FF", color: "#FF7139", types: BASE_TYPES.slice(0, 2) },
];

export type BrowserConfig = {
  browsers: string[];
  dataTypes: Record<string, string[]>;
};

export function defaultBrowserConfig(): BrowserConfig {
  return {
    browsers: BROWSERS.map((b) => b.key),
    dataTypes: Object.fromEntries(BROWSERS.map((b) => [b.key, b.types.map((t) => t.key)])),
  };
}

export function browserEnabled(config: BrowserConfig, key: string) {
  return config.browsers.includes(key);
}
