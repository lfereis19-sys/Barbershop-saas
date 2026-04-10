/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html','./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: { 50:'#fffbeb',100:'#fef3c7',200:'#fde68a',300:'#fcd34d',400:'#fbbf24',500:'#e8b923',600:'#d97706',700:'#b45309',800:'#92400e',900:'#78350f' },
        dark: { 50:'#f7f7f8',100:'#ededf0',200:'#d6d6db',300:'#b4b4bf',400:'#8a8a99',500:'#6b6b7c',600:'#555565',700:'#464654',800:'#3a3a47',900:'#1a1a2e',950:'#0d0d1a' },
      },
      fontFamily: { sans: ['Inter var','Inter','system-ui','sans-serif'] },
    },
  },
  plugins: [],
};
