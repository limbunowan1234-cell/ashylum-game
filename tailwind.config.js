/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0A0A0C', 900: '#060607', 800: '#0E0E11', 700: '#131318', 600: '#1A1A21', 500: '#24242D', 400: '#34343F' },
        gold: { DEFAULT: '#D4AF37', light: '#F1D67A', dark: '#9C7F1E' },
        blood: { DEFAULT: '#E5383B', dark: '#8B0000', deep: '#3A0406' },
        volt: { DEFAULT: '#2E9BFF', dark: '#1767B5' },
        abyss: '#050506',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Oswald', 'Impact', 'sans-serif'],
        sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        gold: '0 0 24px -4px rgba(212,175,55,.55)',
        blood: '0 0 28px -4px rgba(229,56,59,.6)',
        volt: '0 0 24px -4px rgba(46,155,255,.55)',
      },
      keyframes: {
        sweep: { '0%': { transform: 'translateX(-120%)' }, '100%': { transform: 'translateX(220%)' } },
        flicker: { '0%,100%': { opacity: '1' }, '45%': { opacity: '.92' }, '50%': { opacity: '.75' }, '55%': { opacity: '.95' } },
        scan: { '0%': { transform: 'translateY(-10%)' }, '100%': { transform: 'translateY(110vh)' } },
        heartbeat: { '0%,100%': { transform: 'scale(1)' }, '14%': { transform: 'scale(1.08)' }, '28%': { transform: 'scale(1)' }, '42%': { transform: 'scale(1.06)' } },
      },
      animation: {
        sweep: 'sweep 2.8s ease-in-out infinite',
        flicker: 'flicker 4s linear infinite',
        scan: 'scan 7s linear infinite',
        heartbeat: 'heartbeat 1.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
