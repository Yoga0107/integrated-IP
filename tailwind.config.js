/** @type {import('tailwindcss').Config} */
// Warna slate (dan beberapa tint) memakai CSS variable: nilainya dibalik di mode gelap (lihat app/globals.css).
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const shades = (prefix, list) => Object.fromEntries(list.map((n) => [n, v(`${prefix}-${n}`)]));

module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        slate: shades('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
        blue: shades('blue', [50, 100, 200]),
        indigo: shades('indigo', [50, 600]),
        amber: shades('amber', [50, 200, 600]),
        orange: shades('orange', [50, 600]),
        green: shades('green', [50, 600]),
        red: shades('red', [50, 100, 500, 600]),
        emerald: shades('emerald', [50, 600]),
        purple: shades('purple', [50, 600]),
      },
      // Hanya bg-white yang mengikuti tema; text-white tetap putih (teks di atas tombol biru).
      backgroundColor: { white: v('surface') },
    },
  },
  plugins: [],
};
