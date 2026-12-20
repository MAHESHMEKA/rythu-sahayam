import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#0E4D24',
          'green-dark': '#092E16',
          'green-mid': '#14532D',
          'green-tint': '#DCFCE7',
          amber: '#E6A817',
          'amber-bright': '#F2B705',
          cream: '#FBF9F5',
          'emergency-cream': '#FCEFB4',
          'emergency-amber': '#9A4D06',
          footer: '#1C241E',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans Telugu',
          'Noto Sans Devanagari',
          'system-ui',
          'sans-serif',
        ],
        display: [
          'Plus Jakarta Sans',
          'Inter',
          'Noto Sans Telugu',
          'Noto Sans Devanagari',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
