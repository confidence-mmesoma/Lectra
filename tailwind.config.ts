import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { navy: { DEFAULT: "#0F1B33", 800: "#16264A", 700: "#1F3366" }, brand: "#2F5BEA" } } },
  plugins: [],
} satisfies Config;
