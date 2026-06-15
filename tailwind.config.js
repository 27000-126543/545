/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'spf-dark': '#0a1628',
        'spf-panel': '#0f1b2d',
        'spf-border': '#1e3050',
        'spf-blue': '#3B82F6',
        'spf-green': '#10B981',
        'spf-amber': '#F59E0B',
        'spf-red': '#EF4444',
      },
      fontFamily: {
        'heading': ['DM Sans', 'Noto Sans SC', 'sans-serif'],
        'body': ['Noto Sans SC', 'DM Sans', 'sans-serif'],
        'mono': ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'pulse-subtle': 'pulseSubtle 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'value-change': 'valueChange 0.6s ease-out',
      },
    },
  },
  plugins: [],
};
