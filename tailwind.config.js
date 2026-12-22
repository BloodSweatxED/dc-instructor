/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a121a',
        panel: '#152535',
        hairline: '#2f4558',
        accent: '#c8102e', // brand red: fills and large type only
        blush: '#ff8a98', // red light enough for small text on navy
        cool: '#e8edf1',
        steel: '#a3b3bf',
        warn: '#e5b45a',
      },
      fontFamily: {
        display: ['Bungee', 'sans-serif'],
        shade: ['"Bungee Shade"', 'Bungee', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui'],
      },
    },
  },
  plugins: [],
};
