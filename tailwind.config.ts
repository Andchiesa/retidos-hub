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
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        jt: {
          red: "#E60012",
          crimson: "#C80010",
          rose: "#FF3B4B",
          soft: "#FFF0F1",
        },
        surface: {
          light: "#F5F6F8",
          cardLight: "#FFFFFF",
          dark: "#0B0B0E",
          cardDark: "#141419",
          elevatedDark: "#1C1C23",
        },
      },
      borderRadius: {
        "3xl": "1.75rem",
        "4xl": "2rem",
      },
      boxShadow: {
        bento: "0 10px 30px -10px rgba(15, 23, 42, 0.06), 0 2px 6px -2px rgba(15, 23, 42, 0.03)",
        "bento-dark": "0 14px 36px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 0 rgba(255, 255, 255, 0.05)",
        "crimson-glow": "0 16px 36px -10px rgba(230, 0, 18, 0.42)",
      },
    },
  },
  plugins: [],
};

export default config;
