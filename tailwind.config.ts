import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1560px',
    },
    extend: {
      colors: {
        obsidian: 'rgb(var(--tw-obsidian) / <alpha-value>)',
        charcoal: 'rgb(var(--tw-charcoal) / <alpha-value>)',
        amber: 'rgb(var(--tw-amber) / <alpha-value>)',
        gold: 'rgb(var(--tw-gold) / <alpha-value>)',
        copper: 'rgb(var(--tw-copper) / <alpha-value>)',
        cream: 'rgb(var(--tw-cream) / <alpha-value>)',
        'cream-muted': 'var(--cream-muted)',
        hairline: 'var(--hairline)',
        ink: '#1A1512',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        shell: '1560px',
      },
      letterSpacing: {
        eyebrow: '0.22em',
        wide2: '0.12em',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'cue-bounce': {
          '0%, 100%': { transform: 'translateY(0)', opacity: '0.9' },
          '50%': { transform: 'translateY(8px)', opacity: '0.4' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.4)', opacity: '0.8' },
          '100%': { transform: 'scale(2.4)', opacity: '0' },
        },
      },
      animation: {
        marquee: 'marquee 36s linear infinite',
        'cue-bounce': 'cue-bounce 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        'pulse-ring': 'pulse-ring 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite',
      },
    },
  },
  plugins: [],
}

export default config
