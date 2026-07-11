import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#05060a',
          900: '#0a0c14',
          800: '#12141f',
          700: '#1b1e2d',
        },
        neon: {
          violet: '#8b5cf6',
          cyan: '#22d3ee',
          pink: '#ec4899',
          lime: '#a3e635',
        },
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
      },
      backgroundImage: {
        'aurora-1': 'radial-gradient(circle at 20% 20%, rgba(139,92,246,0.35), transparent 40%)',
        'aurora-2': 'radial-gradient(circle at 80% 0%, rgba(34,211,238,0.3), transparent 45%)',
        'aurora-3': 'radial-gradient(circle at 50% 100%, rgba(236,72,153,0.25), transparent 45%)',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0,0,0,0.45)',
        'glow-violet': '0 0 24px rgba(139,92,246,0.35)',
        'glow-cyan': '0 0 24px rgba(34,211,238,0.3)',
      },
      keyframes: {
        drift: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '50%': { transform: 'translate(20px, -20px) scale(1.05)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
      },
      animation: {
        drift: 'drift 12s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
      },
    },
  },
  plugins: [],
};
export default config;
