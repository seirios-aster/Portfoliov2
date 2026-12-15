/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#07080f", soft: "#0d0f1c" },
        // Bu's palette: lime and mint from Buhat, plus his fur.
        bu: { lime: "#cdf464", mint: "#7ef0c4", fur: "#d9a977", cream: "#f3f0ea" },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
