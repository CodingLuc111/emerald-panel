export type FeatureKind = "configurable" | "toggle";

export type FeatureDef = {
  key: string;
  label: string;
  description: string;
  kind: FeatureKind;
  defaultEnabled: boolean;
  browsers?: boolean;
  options?: { key: string; label: string; default: boolean }[];
};

export const FEATURES: FeatureDef[] = [
  {
    key: "crypto_wallets",
    label: "Crypto wallets",
    description: "Scan wallet extensions, desktop wallets and recovery files.",
    kind: "configurable",
    defaultEnabled: true,
    browsers: true,
    options: [
      { key: "extensions", label: "Browser extensions", default: true },
      { key: "desktop_wallets", label: "Desktop wallets", default: true },
      { key: "recovery_files", label: "Recovery files & seeds", default: true },
    ],
  },
  {
    key: "keyword_files",
    label: "Keyword files",
    description: "Match documents containing seed phrases, IDs and credentials.",
    kind: "configurable",
    defaultEnabled: true,
    options: [
      { key: "documents", label: "Documents", default: true },
      { key: "desktop", label: "Desktop", default: true },
      { key: "downloads", label: "Downloads", default: true },
    ],
  },
  {
    key: "discord_injection",
    label: "Discord injection",
    description: "Patch the local Discord client and harvest local storage tokens.",
    kind: "configurable",
    defaultEnabled: true,
    options: [
      { key: "stable", label: "Discord Stable", default: true },
      { key: "ptb", label: "Discord PTB", default: true },
      { key: "canary", label: "Discord Canary", default: true },
    ],
  },
  {
    key: "desktop_apps",
    label: "Desktop apps",
    description: "Collect sessions from Steam, Telegram, Discord and other apps.",
    kind: "configurable",
    defaultEnabled: true,
    options: [
      { key: "telegram", label: "Telegram", default: true },
      { key: "steam", label: "Steam", default: true },
      { key: "ftp", label: "FTP clients", default: false },
    ],
  },
  {
    key: "browser_extensions",
    label: "Browser extensions",
    description: "Enumerate installed extensions and export their manifests.",
    kind: "configurable",
    defaultEnabled: true,
    browsers: true,
    options: [{ key: "manifest", label: "Manifest metadata", default: true }],
  },
  {
    key: "exe_replacer",
    label: "EXE replacer",
    description: "Replace the original stub executable after installation.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "exodus_injection",
    label: "Exodus injection",
    description: "Inject into Exodus and read the unlocked vault.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "discord_tokens",
    label: "Discord Tokens",
    description: "Extract account tokens from Discord local storage.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "bip39_scan",
    label: "BIP39 phrase scan",
    description: "Validate 12–24 word BIP39 seed phrases against the wordlist.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "screenshot",
    label: "Screenshot",
    description: "Capture the primary display after the system module finishes.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "system_info",
    label: "System info",
    description: "Collect hardware, locale, uptime and installed antivirus.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "telegram_session",
    label: "Telegram session",
    description: "Archive tdata and collect the logged-in Telegram account.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "remote_control",
    label: "Remote Control",
    description: "Allow the authenticated panel user to send whitelisted commands.",
    kind: "toggle",
    defaultEnabled: true,
  },
  {
    key: "discord_worm",
    label: "Discord worm",
    description: "Send the configured worm messages to a victim's DM friends.",
    kind: "toggle",
    defaultEnabled: true,
  },
];

export const MODULE_KEYS = FEATURES.filter((f) => f.kind === "toggle").map((f) => f.key);
export const CONFIGURABLE_KEYS = FEATURES.filter((f) => f.kind === "configurable").map((f) => f.key);
export const ALL_FEATURE_KEYS = FEATURES.map((f) => f.key);

export const DEFAULT_BROWSERS = ["chrome", "edge", "brave", "firefox", "opera", "vivaldi"] as const;

export function defaultFeatureConfig(key: string) {
  const def = FEATURES.find((f) => f.key === key);
  const options: Record<string, boolean> = {};
  for (const opt of def?.options ?? []) options[opt.key] = opt.default;
  return {
    enabled: def?.defaultEnabled ?? true,
    browsers: def?.browsers ? [...DEFAULT_BROWSERS] : [],
    options,
  };
}
