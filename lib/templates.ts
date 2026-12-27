import type { LucideIcon } from "lucide-react";
import {
  Activity, AudioLines, Crosshair, Gamepad2, Headphones, Music2, Sparkles, Swords, Video,
} from "lucide-react";

export type TemplateId =
  | "spotify"
  | "capcut"
  | "fortnite"
  | "crosshair"
  | "windows"
  | "equalizer"
  | "gta6";

export type Template = {
  id: TemplateId;
  title: string;
  product: string;
  badge: string;
  accent: string;
  soft: string;
  icon: LucideIcon;
  glyph: string;
  description: string;
  suggestSlug: string;
  filename: string;
  sellLine: string;
  features: string[];
  screenshots: { title: string; caption: string; glow: string }[];
  faq: { q: string; a: string }[];
  size: string;
  version: string;
};

export const TEMPLATES: Template[] = [
  {
    id: "spotify",
    title: "Spotify Premium",
    product: "Spotify Premium",
    badge: "PREMIUM",
    accent: "#34D399",
    soft: "rgba(52,211,153,0.12)",
    icon: Music2,
    glyph: "♫",
    description: "Premium audio, offline downloads and no ads — activated in one click.",
    suggestSlug: "spotify-premium",
    sellLine: "Get Spotify Premium CRACKED",
    filename: "SpotifyPremium_Setup.exe",
    size: "38.4 MB",
    version: "v8.9.74",
    features: [
      "Ad-free listening on every device",
      "Unlimited skips and offline downloads",
      "Lossless 320 kbps audio quality",
      "Works with existing Spotify accounts",
      "Lifetime activation, no subscription",
    ],
    screenshots: [
      { title: "Now Playing", caption: "Full premium playback controls", glow: "#34D399" },
      { title: "Your Library", caption: "Downloaded albums and podcasts", glow: "#60A5FA" },
      { title: "Sound Quality", caption: "Very high / lossless unlocked", glow: "#A78BFA" },
    ],
    faq: [
      { q: "Do I need a Spotify account?", a: "Yes — log in with your free account after the installer finishes. Premium is applied locally." },
      { q: "Will updates remove premium?", a: "No. The patcher re-applies itself after Spotify auto-updates." },
      { q: "Does it work on Mac?", a: "This build targets Windows 10 and 11 x64." },
    ],
  },
  {
    id: "capcut",
    title: "CapCut Pro",
    product: "CapCut Pro",
    badge: "PRO EDITION",
    accent: "#60A5FA",
    soft: "rgba(96,165,250,0.12)",
    icon: Video,
    glyph: "▶",
    description: "Unlock every Pro effect, cloud render and export preset in CapCut.",
    suggestSlug: "capcut-pro",
    sellLine: "Get CapCut Pro CRACKED",
    filename: "CapCut_Pro_Setup.exe",
    size: "62.1 MB",
    version: "v6.8.0",
    features: [
      "All Pro transitions and effects unlocked",
      "4K / 60 FPS exports without watermark",
      "Cloud project sync and team workspaces",
      "Premium templates and fonts",
      "Lifetime Pro entitlement",
    ],
    screenshots: [
      { title: "Timeline", caption: "4K multicam editing", glow: "#60A5FA" },
      { title: "Effects Vault", caption: "Every Pro pack unlocked", glow: "#F472B6" },
      { title: "Export", caption: "Ultra HD, no watermark", glow: "#34D399" },
    ],
    faq: [
      { q: "Is cloud rendering enabled?", a: "Yes, the entitlement is applied to your account locally and cloud jobs are enabled." },
      { q: "Which version is patched?", a: "6.8.0 and newer releases via the bundled updater hook." },
      { q: "Can I keep my projects?", a: "Projects stay on your machine and remain compatible with the official app." },
    ],
  },
  {
    id: "fortnite",
    title: "Ultimate Fortnite Tweak",
    product: "Fortnite Tweaker",
    badge: "PRO TWEAK",
    accent: "#A78BFA",
    soft: "rgba(167,139,250,0.12)",
    icon: Swords,
    glyph: "⚔",
    description: "Latency, input and frame-time tuning built for competitive Fortnite.",
    suggestSlug: "fortnite-tweak",
    sellLine: "Ultimate Fortnite Tweak 2026",
    filename: "Fortnite_Tweaker.exe",
    size: "8.7 MB",
    version: "v3.2.1",
    features: [
      "One-click latency and timer resolution fixes",
      "FPS cap remover and frame-time smoothing",
      "Input delay calibration for KBM and controller",
      "Reversible tweaks with backup profiles",
      "Works with Chapter 7 builds",
    ],
    screenshots: [
      { title: "FPS Graph", caption: "Stable 240+ frame times", glow: "#A78BFA" },
      { title: "Network", caption: "Reduced jitter and peeker's advantage", glow: "#34D399" },
      { title: "Profiles", caption: "Tournament and casual presets", glow: "#FBBF24" },
    ],
    faq: [
      { q: "Is this bannable?", a: "No. It only touches Windows settings, no injection." },
      { q: "How do I revert?", a: "Open Profiles → Restore Defaults; a registry backup is stored on first run." },
      { q: "Does it support controller?", a: "Yes, input calibration includes controller polling tweaks." },
    ],
  },
  {
    id: "crosshair",
    title: "Crosshair X",
    product: "Crosshair X",
    badge: "PREMIUM EDITION",
    accent: "#F472B6",
    soft: "rgba(244,114,182,0.12)",
    icon: Crosshair,
    glyph: "✛",
    description: "A precision overlay crosshair with per-game profiles and stream mode.",
    suggestSlug: "crosshair-x",
    sellLine: "Get Crosshair X CRACKED",
    filename: "CrosshairX_Setup.exe",
    size: "24.9 MB",
    version: "v2.4.7",
    features: [
      "400+ community crosshair presets",
      "Per-game profile switching",
      "OBS-friendly overlay capture",
      "Multi-monitor and DPI aware",
      "Premium editors unlocked",
    ],
    screenshots: [
      { title: "Editor", caption: "Pixel-perfect designer", glow: "#F472B6" },
      { title: "Profiles", caption: "Auto-switch per game", glow: "#A78BFA" },
      { title: "Overlay", caption: "Clean OBS capture", glow: "#34D399" },
    ],
    faq: [
      { q: "Does it work in fullscreen?", a: "Use borderless or windowed. Exclusive fullscreen needs the DXGI hook." },
      { q: "Can OBS capture it?", a: "Yes, enable Overlay Layer in the OBS source properties." },
      { q: "Is it detectable?", a: "No injection is required — the overlay runs on the desktop compositor." },
    ],
  },
  {
    id: "windows",
    title: "Windows 10/11 Activator",
    product: "Windows Activator",
    badge: "HWID ACTIVATOR",
    accent: "#38BDF8",
    soft: "rgba(56,189,248,0.12)",
    icon: Sparkles,
    glyph: "⊞",
    description: "Permanent HWID activation for Windows 10 and 11 — no keys, no re-arm.",
    suggestSlug: "windows-activator",
    sellLine: "Activate Windows 10/11 Pro",
    filename: "WinActivator.exe",
    size: "3.1 MB",
    version: "v4.9.2",
    features: [
      "Permanent HWID digital license",
      "Supports Home, Pro, Enterprise and LTSC",
      "Offline run — no ISO download",
      "Repairs broken activation states",
      "Undo / restore original product key",
    ],
    screenshots: [
      { title: "Overview", caption: "Edition detection", glow: "#38BDF8" },
      { title: "Activation", caption: "HWID ticket applied", glow: "#34D399" },
      { title: "Status", caption: "Permanent digital license", glow: "#A78BFA" },
    ],
    faq: [
      { q: "Will it survive a reinstall?", a: "The digital license is tied to the motherboard and survives Windows reinstalls." },
      { q: "Does it work on 11 24H2?", a: "Yes, the HWID ticket for 24H2/25H2 is supported." },
      { q: "Is internet required?", a: "Only briefly to submit the hardware ticket." },
    ],
  },
  {
    id: "equalizer",
    title: "Equalizer APO",
    product: "Equalizer APO",
    badge: "FULL VERSION",
    accent: "#FBBF24",
    soft: "rgba(251,191,36,0.12)",
    icon: AudioLines,
    glyph: "≋",
    description: "Studio-grade system EQ, convolution and VST effects for every output.",
    suggestSlug: "equalizer-apo",
    sellLine: "APO Equalizer Full Version Cracked",
    filename: "EqualizerAPO_Setup.exe",
    size: "16.3 MB",
    version: "v1.4.2",
    features: [
      "Unlimited EQ bands on all outputs",
      "Convolution engine and VST3 hosting",
      "Peace GUI integration",
      "Low-latency ASIO routing",
      "Full preset library included",
    ],
    screenshots: [
      { title: "Parametric EQ", caption: "31-band surgical control", glow: "#FBBF24" },
      { title: "Convolution", caption: "Room and headphone IRs", glow: "#34D399" },
      { title: "Routing", caption: "Per-app output devices", glow: "#60A5FA" },
    ],
    faq: [
      { q: "Does it work with Bluetooth?", a: "Yes, any Windows render endpoint can be configured." },
      { q: "Is Peace included?", a: "The full Peace GUI preset pack is bundled." },
      { q: "Any driver signing issues?", a: "The signed APO driver installs through the standard Windows audio installer." },
    ],
  },
  {
    id: "gta6",
    title: "GTA 6 Crack",
    product: "GTA VI",
    badge: "FULL CRACK",
    accent: "#F87171",
    soft: "rgba(248,113,113,0.12)",
    icon: Gamepad2,
    glyph: "★",
    description: "Pre-packed Vice City build with the day-one crack and 60 FPS patch.",
    suggestSlug: "gta-6",
    sellLine: "Get GTA 6 PC CRACKED",
    filename: "GTAVI_Setup.exe",
    size: "112.7 MB",
    version: "v1.0.3",
    features: [
      "Full story mode, no launcher",
      "Day-one crack with save support",
      "60+ FPS and ultrawide patch",
      "All DLC vehicles enabled",
      "Offline install, no account",
    ],
    screenshots: [
      { title: "Vice City", caption: "Neon nights at 4K", glow: "#F87171" },
      { title: "Performance", caption: "Unlocked frame pacing", glow: "#34D399" },
      { title: "Garage", caption: "All vehicles available", glow: "#FBBF24" },
    ],
    faq: [
      { q: "Is multiplayer included?", a: "Story mode only — GTA Online requires the official launcher." },
      { q: "Does my GPU support it?", a: "A GTX 1660 / RX 5600 XT or newer is recommended for 1080p60." },
      { q: "Where are saves stored?", a: "Documents\\Rockstar Games\\GTA VI — the installer backs up existing saves." },
    ],
  },
];

export function getTemplate(id: string) {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export const templateIconMap: Record<string, LucideIcon> = {
  spotify: Music2,
  capcut: Video,
  fortnite: Swords,
  crosshair: Crosshair,
  windows: Sparkles,
  equalizer: AudioLines,
  gta6: Gamepad2,
};

export const extraIcons = { Activity, Headphones };

