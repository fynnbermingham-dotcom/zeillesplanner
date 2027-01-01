/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        sunk: 'rgb(var(--sunk) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        zee: 'rgb(var(--zee) / <alpha-value>)',
        zeeInk: 'rgb(var(--zee-ink) / <alpha-value>)',
        kop: 'rgb(var(--kop) / <alpha-value>)',
        kopInk: 'rgb(var(--kop-ink) / <alpha-value>)',
        rand: 'rgb(var(--rand) / <alpha-value>)',
        doek: 'rgb(var(--doek) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        st0: 'rgb(var(--st0) / <alpha-value>)',
        st1: 'rgb(var(--st1) / <alpha-value>)',
        st2: 'rgb(var(--st2) / <alpha-value>)',
        st3: 'rgb(var(--st3) / <alpha-value>)',
      },
      // Hoek van een zeil: drie ronde hoeken en één scherpe halshoek.
      borderRadius: {
        lg: '8px 8px 8px 2px',
        xl: '10px 10px 10px 2px',
        '2xl': '12px 12px 12px 3px',
      },
      fontFamily: {
        cijfer: ['"Saira Extra Condensed"', '"Arial Narrow"', 'sans-serif'],
        sans: ['"Saira Semi Condensed"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
