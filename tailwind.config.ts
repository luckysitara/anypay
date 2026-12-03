import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#0d1217", 2: "#0a0e12" },
        surface: { DEFAULT: "#13191f", 2: "#19212a" },
        fg: { DEFAULT: "#dfe5ec", 2: "#becbda" },
        muted: "#8796a6",
        faint: "#5b6876",
        border: { DEFAULT: "rgba(223,229,236,0.09)", strong: "rgba(223,229,236,0.16)" },
        brand: {
          DEFAULT: "#4bcc00",
          hi: "#5cce14",
          face: "#80e038",
          base: "#35af00",
          ink: "#0b2a00",
          wash: "rgba(75,204,0,0.1)",
          glow: "rgba(92,206,20,0.35)",
        },
        purple: { DEFAULT: "#a855f7", wash: "rgba(168,85,247,0.12)" },
        amber: { DEFAULT: "#f5b13d", wash: "rgba(245,177,61,0.12)" },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "10px",
        lg: "16px",
      },
      animation: {
        "slide-down": "slideDown 0.3s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4,0,0.6,1) infinite",
      },
      keyframes: {
        slideDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
