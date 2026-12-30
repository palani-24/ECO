/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef8f1',
          100: '#d9f0e2',
          200: '#b4e1c7',
          300: '#84cda5',
          400: '#4db380',
          500: '#1f9563',
          600: '#127a4f', // Cabinet Green
          700: '#0e6140',
          800: '#0c4d34',
          900: '#0a3f2c',
        },
        accent: {
          light: '#8fb9a1',
          dark: '#0d7a52',
        },
        pine: {
          DEFAULT: '#0b2a1e',
          700: '#143b2c',
          900: '#071911',
        },
        leaf: '#0d7a52',
        lime: '#d7f27c',
        paper: '#f5f7f1',
        dark: {
          bg: '#05130d',
          card: '#0c1f17',
          border: '#1a3227',
          text: '#f3f8f2',
          textMuted: '#9fb3a6'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Outfit', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        glassDark: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      }
    },
  },
  plugins: [],
  darkMode: 'class',
}
