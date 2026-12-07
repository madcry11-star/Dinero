import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        tinta: "#1B2B34",
        monte: { DEFAULT: "#1F8A5B", dark: "#166B46", soft: "#E3F4EA" },
        sol: { DEFAULT: "#FFC53D", soft: "#FFF3CF" },
        coral: { DEFAULT: "#E8574A", soft: "#FDE5E2" },
        fondo: "#F4F8F6",
      },
      fontFamily: {
        display: ["var(--font-fredoka)", "system-ui", "sans-serif"],
        sans: ["var(--font-nunito)", "system-ui", "sans-serif"],
      },
      borderRadius: { "4xl": "2rem" },
    },
  },
  plugins: [],
};
export default config;
