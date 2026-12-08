import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Colours read CSS variables defined in app/globals.css (spec Option B: ivory, navy, saffron).
      colors: {
        cream: "rgb(var(--c-cream) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        card: "rgb(var(--c-card) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        flame: "rgb(var(--c-flame) / <alpha-value>)",
        tint: "rgb(var(--c-tint) / <alpha-value>)",
        missing: "rgb(var(--c-missing) / <alpha-value>)",
      },
      fontFamily: { sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui"], mono: ["var(--font-geist-mono)", "ui-monospace"], serif: ["Instrument Serif", "ui-serif", "Georgia"] },
    },
  },
  plugins: [],
} satisfies Config;
