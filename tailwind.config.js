
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F0F7FF",
          100: "#DCEBFF",
          500: "#3478F6",
          600: "#2563EB",
          900: "#15243B",
        },
      },
    },
  },
  plugins: [],
};
