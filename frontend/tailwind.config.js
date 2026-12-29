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
          50: '#F6F9FE',
          100: '#EDF2FA',
          200: '#D7E3FC',
          300: '#CCDBFD',
          400: '#C1D3FE',
          500: '#ABC4FF',
          600: '#4A68BA',
          700: '#3B5499',
          800: '#2C3F75',
        }
      },
      fontFamily: {
        sans: ['Outfit Variable', 'Outfit', 'sans-serif'],
      },
      keyframes: {
        'fade-in-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: { 'fade-in-up': 'fade-in-up 0.25s ease-out' },
    },
  },
  plugins: [],
}