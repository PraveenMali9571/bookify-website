import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bookify: {
          maroon: '#800020',
          'maroon-dark': '#5A0017',
          'maroon-light': '#9E1B3B',
          cream: '#FFF5E6',
          'cream-light': '#FFFBF2',
          'cream-dark': '#F5E6CC',
          gold: '#D6A84B',
          'gold-light': '#F3DE9A',
          'gold-dark': '#B3872F',
          brown: '#351B1B',
          'brown-light': '#5A3D3D',
        },
      },
      boxShadow: {
        'clay-card': '8px 8px 18px rgba(53, 27, 27, 0.07), -8px -8px 18px rgba(255, 255, 255, 0.85)',
        'clay-card-hover': '12px 12px 24px rgba(53, 27, 27, 0.12), -10px -10px 20px rgba(255, 255, 255, 0.95)',
        'clay-inset': 'inset 3px 3px 6px rgba(53, 27, 27, 0.08), inset -3px -3px 6px rgba(255, 255, 255, 0.8)',
        'clay-btn-maroon': '4px 6px 14px rgba(128, 0, 32, 0.35), inset 1px 1px 2px rgba(255, 255, 255, 0.3)',
        'clay-btn-gold': '4px 6px 14px rgba(214, 168, 75, 0.35), inset 1px 1px 2px rgba(255, 255, 255, 0.4)',
      },
      borderRadius: {
        clay: '1.25rem',
      },
    },
  },
  plugins: [],
};

export default config;

