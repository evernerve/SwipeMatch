/** @type {import('tailwindcss').Config} */
const leaf = {
  DEFAULT: '#0E8A53',
  50: '#ECFBF3',
  100: '#D2F5E1',
  200: '#A6EAC5',
  300: '#6DDAA2',
  400: '#37C67E',
  500: '#1DB870',
  600: '#0E8A53',
  700: '#0C7045',
  800: '#0C5938',
  900: '#0A4930',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // You are green, your friend is coral, and where they overlap is a match.
        ink: '#101814',
        paper: '#F6F5F1',
        coral: { 50: '#FFF1EE', 100: '#FFE0DA', 500: '#FF6B57', 600: '#E94B36', 700: '#BE3524' },
        primary: leaf,
        green: leaf,
        gray: {
          50: '#FAF9F7',
          100: '#F1F0EB',
          200: '#E5E3DC',
          300: '#D0CEC5',
          400: '#A3A69E',
          500: '#747A74',
          600: '#555C56',
          700: '#3A423C',
          800: '#222B25',
          900: '#101814',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,20,.05), 0 8px 24px -8px rgba(16,24,20,.12)',
        lift: '0 2px 6px rgba(16,24,20,.08), 0 24px 48px -16px rgba(16,24,20,.32)',
      },
    },
  },
  plugins: [],
}
