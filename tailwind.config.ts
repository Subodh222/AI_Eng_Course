import type { Config } from 'tailwindcss'

const rgb = (v: string) => `rgb(var(--${v}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: rgb('bg'),
        subtle: rgb('subtle'),
        line: rgb('line'),
        fg: rgb('fg'),
        muted: rgb('muted'),
        faint: rgb('faint'),
        accent: rgb('accent'),
        'accent-fg': rgb('accent-fg'),
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        read: ['Charter', 'Bitstream Charter', 'Sitka Text', 'Cambria', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SF Mono', 'Menlo', 'Consolas', 'Liberation Mono', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config
