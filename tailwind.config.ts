import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#000000",
        card: "#0A0A0A",
        "card-elevated": "#101011",
        border: "#262626",
        hover: "#171718",
        emerald: {
          DEFAULT: "#34D399",
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          300: "#6EE7B7",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
          800: "#065F46",
          900: "#064E3B",
        },
        danger: "#EF4444",
        "danger-dim": "#3A1618",
        ink: "#EDEDED",
        muted: "#9A9A9A",
        faint: "#727272",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "DM Sans", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "Consolas", "monospace"],
      },
      fontSize: {
        h1: ["40px", { lineHeight: "46px", fontWeight: "700", letterSpacing: "-0.03em" }],
        h2: ["28px", { lineHeight: "34px", fontWeight: "600", letterSpacing: "-0.02em" }],
      },
      borderRadius: {
        card: "12px",
        input: "6px",
      },
      boxShadow: {
        focus: "0 0 0 2px rgba(255,255,255,0.55)",
        card: "none",
        pop: "0 24px 64px -12px rgba(0,0,0,0.8)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { transform: "translateX(24px)", opacity: "0" },
          to: { transform: "translateX(0)", opacity: "1" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 160ms ease-out",
        "slide-in": "slide-in 200ms ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
